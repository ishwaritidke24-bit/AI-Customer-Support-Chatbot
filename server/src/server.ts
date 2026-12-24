import { createApp } from './app.js'
import { connectDB, disconnectDB } from './config/db.js'
import { env } from './config/env.js'

async function start() {
  try {
    await connectDB(env.MONGODB_URI)
    console.log('MongoDB connected')

    const app = createApp()
    const server = app.listen(env.PORT, () => {
      console.log(`Kairo API listening on port ${env.PORT} (${env.NODE_ENV})`)
    })

    const shutdown = async (signal: string) => {
      console.log(`Received ${signal}, shutting down gracefully...`)
      server.close(async () => {
        await disconnectDB()
        process.exit(0)
      })
    }

    process.on('SIGINT', () => void shutdown('SIGINT'))
    process.on('SIGTERM', () => void shutdown('SIGTERM'))
  } catch (err) {
    console.error('Failed to start server:', err)
    process.exit(1)
  }
}

void start()
