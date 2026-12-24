import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { MongoMemoryServer } from 'mongodb-memory-server'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../app.js'
import { connectDB, disconnectDB } from '../config/db.js'
import { env } from '../config/env.js'
import { Conversation } from '../models/Conversation.js'
import { KnowledgeArticle } from '../models/KnowledgeArticle.js'
import { Message } from '../models/Message.js'
import { Ticket } from '../models/Ticket.js'
import { User } from '../models/User.js'

let mongoServer: MongoMemoryServer
const app = createApp()

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create()
  await connectDB(mongoServer.getUri())
})

afterAll(async () => {
  await disconnectDB()
  await mongoServer.stop()
})

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Conversation.deleteMany({}),
    Message.deleteMany({}),
    Ticket.deleteMany({}),
    KnowledgeArticle.deleteMany({}),
  ])
})

async function createStaffUser(role: 'agent' | 'admin') {
  const passwordHash = await bcrypt.hash('StaffPass123!', 10)
  const user = await User.create({
    name: `Test ${role}`,
    email: `${role}@kairo.test`,
    passwordHash,
    role,
  })
  const token = jwt.sign({ sub: user._id.toString(), role: user.role }, env.JWT_SECRET, {
    expiresIn: '1h',
  })
  return { user, token }
}

describe('Kairo API v1', () => {
  it('reports healthy database connection on GET /api/v1/health', async () => {
    const res = await request(app).get('/api/v1/health')
    expect(res.status).toBe(200)
    expect(res.body.database).toBe('connected')
  })

  it('registers, logs in, and protects /auth/me without exposing passwordHash', async () => {
    const unauth = await request(app).get('/api/v1/auth/me')
    expect(unauth.status).toBe(401)

    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Alice Customer',
      email: 'alice@example.com',
      password: 'StrongPassword123!',
      role: 'admin', // should be ignored and forced to customer
    })
    expect(reg.status).toBe(201)
    expect(reg.body.data.user.role).toBe('customer')
    expect(reg.body.data.user.passwordHash).toBeUndefined()
    expect(reg.body.data.token).toBeTruthy()

    const login = await request(app).post('/api/v1/auth/login').send({
      email: 'alice@example.com',
      password: 'StrongPassword123!',
    })
    expect(login.status).toBe(200)

    const me = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${login.body.data.token}`)
    expect(me.status).toBe(200)
    expect(me.body.data.user.email).toBe('alice@example.com')
  })

  it('manages conversations, messages, and enforces ownership', async () => {
    const alice = await request(app).post('/api/v1/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    })
    const bob = await request(app).post('/api/v1/auth/register').send({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'Password123!',
    })

    const aliceToken = alice.body.data.token
    const bobToken = bob.body.data.token

    const convRes = await request(app)
      .post('/api/v1/conversations')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        title: 'Webhook 429 issue',
        initialMessage: 'Our webhook is returning 429s.',
      })

    expect(convRes.status).toBe(201)
    const convId = convRes.body.data.conversation._id

    const msgRes = await request(app)
      .post(`/api/v1/conversations/${convId}/messages`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ content: 'Happened right after Scale upgrade.' })
    expect(msgRes.status).toBe(201)

    const getRes = await request(app)
      .get(`/api/v1/conversations/${convId}`)
      .set('Authorization', `Bearer ${aliceToken}`)
    expect(getRes.status).toBe(200)
    expect(getRes.body.data.messages).toHaveLength(2)

    const forbidden = await request(app)
      .get(`/api/v1/conversations/${convId}`)
      .set('Authorization', `Bearer ${bobToken}`)
    expect(forbidden.status).toBe(403)

    // Create a second conversation for Alice, then test DELETE isolation & message cleanup
    const conv2Res = await request(app)
      .post('/api/v1/conversations')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ title: 'Keep this chat' })
    const conv2Id = conv2Res.body.data.conversation._id

    // Bob cannot delete Alice's conversation
    const bobDelete = await request(app)
      .delete(`/api/v1/conversations/${convId}`)
      .set('Authorization', `Bearer ${bobToken}`)
    expect(bobDelete.status).toBe(403)

    // Alice deletes conv1 -> conv1 and its messages are removed, conv2 remains
    const aliceDelete = await request(app)
      .delete(`/api/v1/conversations/${convId}`)
      .set('Authorization', `Bearer ${aliceToken}`)
    expect(aliceDelete.status).toBe(200)

    const remainingMessages = await Message.find({ conversationId: convId })
    expect(remainingMessages).toHaveLength(0)

    const listAfter = await request(app)
      .get('/api/v1/conversations')
      .set('Authorization', `Bearer ${aliceToken}`)
    expect(listAfter.body.data.conversations).toHaveLength(1)
    expect(listAfter.body.data.conversations[0]._id).toBe(conv2Id)
  })

  it('creates sequential tickets and restricts assignment to agents/admins', async () => {
    const customer = await request(app).post('/api/v1/auth/register').send({
      name: 'Customer',
      email: 'cust@example.com',
      password: 'Password123!',
    })
    const custToken = customer.body.data.token
    const { user: agent, token: agentToken } = await createStaffUser('agent')

    const conv = await request(app)
      .post('/api/v1/conversations')
      .set('Authorization', `Bearer ${custToken}`)
      .send({ title: 'Billing duplicate' })

    const ticketRes = await request(app)
      .post('/api/v1/tickets')
      .set('Authorization', `Bearer ${custToken}`)
      .send({
        conversationId: conv.body.data.conversation._id,
        subject: 'Duplicate charge on INV-902',
        description: 'Charged twice after upgrading plan.',
        category: 'billing',
        priority: 'high',
      })

    expect(ticketRes.status).toBe(201)
    expect(ticketRes.body.data.ticket.ticketNumber).toMatch(/^KAI-\d+$/)
    const ticketId = ticketRes.body.data.ticket._id

    const custAssign = await request(app)
      .patch(`/api/v1/tickets/${ticketId}/assign`)
      .set('Authorization', `Bearer ${custToken}`)
      .send({ agentId: agent._id.toString() })
    expect(custAssign.status).toBe(403)

    const agentAssign = await request(app)
      .patch(`/api/v1/tickets/${ticketId}/assign`)
      .set('Authorization', `Bearer ${agentToken}`)
      .send({ agentId: agent._id.toString() })
    expect(agentAssign.status).toBe(200)
    expect(agentAssign.body.data.ticket.status).toBe('in-progress')
    expect(agentAssign.body.data.ticket.assignedAgentId).toBe(agent._id.toString())
  })

  it('creates, searches, updates, and deletes knowledge base articles with RBAC', async () => {
    const { token: agentToken } = await createStaffUser('agent')
    const { token: adminToken } = await createStaffUser('admin')

    const createRes = await request(app)
      .post('/api/v1/knowledge')
      .set('Authorization', `Bearer ${agentToken}`)
      .send({
        title: 'Scale Plan Rate Limits',
        content: 'Plan upgrades propagate to edge rate-limiters within 5 minutes.',
        category: 'api',
        tags: ['rate-limit', '429'],
        metadata: { version: '1.0.0', embeddingReady: false, chunkCount: 1 },
      })

    expect(createRes.status).toBe(201)
    const articleId = createRes.body.data.article._id

    const searchRes = await request(app).get('/api/v1/knowledge?q=429')
    expect(searchRes.status).toBe(200)
    expect(searchRes.body.data.articles).toHaveLength(1)

    const agentDelete = await request(app)
      .delete(`/api/v1/knowledge/${articleId}`)
      .set('Authorization', `Bearer ${agentToken}`)
    expect(agentDelete.status).toBe(403)

    const adminDelete = await request(app)
      .delete(`/api/v1/knowledge/${articleId}`)
      .set('Authorization', `Bearer ${adminToken}`)
    expect(adminDelete.status).toBe(200)
  })
})
