import mongoose from 'mongoose'

export async function connectDB(uri: string): Promise<typeof mongoose> {
  mongoose.set('strictQuery', true)

  const conn = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
  })

  return conn
}

export async function disconnectDB(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect()
  }
}
