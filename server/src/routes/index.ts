import { Router } from 'express'
import mongoose from 'mongoose'
import authRoutes from './auth.routes.js'
import conversationRoutes from './conversation.routes.js'
import ticketRoutes from './ticket.routes.js'
import knowledgeRoutes from './knowledge.routes.js'

const router = Router()

router.get('/health', (_req, res) => {
  const dbReady = mongoose.connection.readyState === 1
  res.status(dbReady ? 200 : 503).json({
    success: dbReady,
    status: dbReady ? 'ok' : 'degraded',
    database: dbReady ? 'connected' : 'disconnected',
  })
})

router.use('/auth', authRoutes)
router.use('/conversations', conversationRoutes)
router.use('/tickets', ticketRoutes)
router.use('/knowledge', knowledgeRoutes)

export default router
