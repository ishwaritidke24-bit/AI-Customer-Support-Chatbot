import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { env } from './config/env.js'
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js'
import { apiRateLimiter } from './middleware/rateLimiter.js'
import v1Routes from './routes/index.js'

export function createApp() {
  const app = express()
  app.set('trust proxy', 1)

  app.use(helmet())
  app.use(
    cors({
      origin: env.corsOrigins,
      credentials: true,
    })
  )
  app.use(express.json({ limit: '100kb' }))

  if (env.NODE_ENV !== 'test') {
    app.use('/api', apiRateLimiter)
  }

  app.use('/api/v1', v1Routes)

  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}
