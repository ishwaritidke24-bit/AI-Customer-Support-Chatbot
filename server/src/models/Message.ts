import mongoose, { Schema, type Document, type Types } from 'mongoose'

export type MessageSenderType = 'customer' | 'assistant' | 'agent' | 'system'

export interface IMessage extends Document {
  conversationId: Types.ObjectId
  senderId?: Types.ObjectId | null
  senderType: MessageSenderType
  content: string
  citations: string[]
  metadata: Record<string, unknown>
  createdAt: Date
  updatedAt: Date
}

const messageSchema = new Schema<IMessage>(
  {
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
      index: true,
    },
    senderId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    senderType: {
      type: String,
      enum: ['customer', 'assistant', 'agent', 'system'],
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 8000,
    },
    citations: {
      type: [String],
      default: [],
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.__v
        return ret
      },
    },
  }
)

messageSchema.index({ conversationId: 1, createdAt: 1 })

export const Message = mongoose.model<IMessage>('Message', messageSchema)
