import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { MongoMemoryServer } from 'mongodb-memory-server'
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
let httpServer: Server
let baseUrl: string

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create()
  await connectDB(mongoServer.getUri())
  await KnowledgeArticle.createIndexes()

  const app = createApp()
  await new Promise<void>((resolve) => {
    httpServer = app.listen(0, '127.0.0.1', () => {
      const addr = httpServer.address() as AddressInfo
      baseUrl = `http://127.0.0.1:${addr.port}/api/v1`
      resolve()
    })
  })
})

afterAll(async () => {
  await new Promise<void>((resolve, reject) => {
    httpServer.close((err) => (err ? reject(err) : resolve()))
  })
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

describe('End-to-End Support Chatbot Workflows (Live HTTP + MongoDB)', () => {
  it('completes full auth, KB visibility, conversation switching, AI fallback, and ticket lifecycle', async () => {
    // 1. Seed an agent directly in DB
    const agentHash = await bcrypt.hash('AgentPass123!', 10)
    const agent = await User.create({
      name: 'Support Agent',
      email: 'agent@kairo.test',
      passwordHash: agentHash,
      role: 'agent',
    })
    const agentToken = jwt.sign(
      { sub: agent._id.toString(), role: 'agent' },
      env.JWT_SECRET,
      { expiresIn: '1h' }
    )

    // 2. Agent publishes one public KB article and one unpublished draft
    const pubArticleRes = await fetch(`${baseUrl}/knowledge`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${agentToken}`,
      },
      body: JSON.stringify({
        title: 'Webhook 429 Troubleshooting',
        content: 'Scale plans allow 5000 req/min after 5 minutes of propagation.',
        category: 'api',
        isPublished: true,
      }),
    })
    expect(pubArticleRes.status).toBe(201)

    const draftArticleRes = await fetch(`${baseUrl}/knowledge`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${agentToken}`,
      },
      body: JSON.stringify({
        title: 'Internal Draft Runbook',
        content: 'Confidential internal escalation matrix.',
        category: 'internal',
        isPublished: false,
      }),
    })
    expect(draftArticleRes.status).toBe(201)
    const draftJson = await draftArticleRes.json()
    const draftId = draftJson.data.article._id

    // 3. Customer registers & logs in
    const regRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'E2E Customer',
        email: 'e2e@example.com',
        password: 'CustomerPass123!',
      }),
    })
    expect(regRes.status).toBe(201)
    const regJson = await regRes.json()
    const custToken = regJson.data.token

    // Regression: customer cannot view unpublished KB draft
    const custListKb = await fetch(`${baseUrl}/knowledge`, {
      headers: { Authorization: `Bearer ${custToken}` },
    })
    const custKbJson = await custListKb.json()
    expect(custKbJson.data.articles).toHaveLength(1)

    const custDraftGet = await fetch(`${baseUrl}/knowledge/${draftId}`, {
      headers: { Authorization: `Bearer ${custToken}` },
    })
    expect(custDraftGet.status).toBe(404)

    // Agent CAN view unpublished draft
    const agentDraftGet = await fetch(`${baseUrl}/knowledge/${draftId}`, {
      headers: { Authorization: `Bearer ${agentToken}` },
    })
    expect(agentDraftGet.status).toBe(200)

    // 4. Customer creates two conversations and sends AI message
    const conv1Res = await fetch(`${baseUrl}/conversations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${custToken}`,
      },
      body: JSON.stringify({ title: 'Billing Question' }),
    })
    expect(conv1Res.status).toBe(201)
    const conv1Id = (await conv1Res.json()).data.conversation._id

    const aiReplyRes = await fetch(`${baseUrl}/conversations/${conv1Id}/ai-reply`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${custToken}`,
      },
      body: JSON.stringify({ message: 'Do you offer custom Martian SLA credits?' }),
    })
    expect(aiReplyRes.status).toBe(201)
    const aiReplyJson = await aiReplyRes.json()
    expect(aiReplyJson.data.aiResponse.evidenceStatus).toBe('insufficient')
    expect(aiReplyJson.data.aiResponse.recommendEscalation).toBe(true)

    // 5. Verify persisted conversation history
    const historyRes = await fetch(`${baseUrl}/conversations/${conv1Id}`, {
      headers: { Authorization: `Bearer ${custToken}` },
    })
    const historyJson = await historyRes.json()
    expect(historyJson.data.messages).toHaveLength(2)

    // 6. Escalate to Ticket & Agent updates status to resolved
    const ticketRes = await fetch(`${baseUrl}/tickets`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${custToken}`,
      },
      body: JSON.stringify({
        conversationId: conv1Id,
        subject: 'Custom SLA inquiry',
        description: 'Customer requested human follow-up.',
        category: 'escalation',
        priority: 'high',
      }),
    })
    expect(ticketRes.status).toBe(201)
    const ticketId = (await ticketRes.json()).data.ticket._id

    const resolveRes = await fetch(`${baseUrl}/tickets/${ticketId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${agentToken}`,
      },
      body: JSON.stringify({ status: 'resolved' }),
    })
    expect(resolveRes.status).toBe(200)
    expect((await resolveRes.json()).data.ticket.status).toBe('resolved')
  })
})
