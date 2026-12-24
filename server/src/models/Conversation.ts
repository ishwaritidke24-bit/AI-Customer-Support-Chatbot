import mongoose, { Schema, type Document, type Types } from 'mongoose'

export type ConversationStatus = 'active' | 'resolved' | 'escalated' | 'archived'
export type ConversationChannel = 'web' | 'email' | 'api'

export interface IConversation extends Document {
  userId: Types.ObjectId
  assignedAgentId?: Types.ObjectId | null
  title: string
  channel: ConversationChannel
  status: ConversationStatus
  lastMessageAt: Date
  createdAt: Date
  updatedAt: Date
}

const conversationSchema = new Schema<IConversation>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    assignedAgentId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    channel: {
      type: String,
      enum: ['web', 'email', 'api'],
      default: 'web',
    },
    status: {
      type: String,
      enum: ['active', 'resolved', 'escalated', 'archived'],
      default: 'active',
      index: true,
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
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

export const Conversation = mongoose.model<IConversation>('Conversation', conversationSchema)
