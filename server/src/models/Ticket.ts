import mongoose, { Schema, type Document, type Types } from 'mongoose'

export type TicketStatus = 'open' | 'in-progress' | 'resolved' | 'escalated'
export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent'

interface ICounter {
  _id: string
  seq: number
}

const counterSchema = new Schema<ICounter>({
  _id: { type: String, required: true },
  seq: { type: Number, default: 1000 },
})

const Counter = mongoose.model<ICounter>('Counter', counterSchema)

export async function getNextTicketNumber(): Promise<string> {
  const counter = await Counter.findByIdAndUpdate(
    'ticket',
    { $inc: { seq: 1 } },
    { returnDocument: 'after', upsert: true }
  )
  return `KAI-${counter.seq}`
}

export interface ITicket extends Document {
  ticketNumber: string
  conversationId: Types.ObjectId
  requesterId: Types.ObjectId
  assignedAgentId?: Types.ObjectId | null
  subject: string
  description: string
  category: string
  status: TicketStatus
  priority: TicketPriority
  createdAt: Date
  updatedAt: Date
}

const ticketSchema = new Schema<ITicket>(
  {
    ticketNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
      index: true,
    },
    requesterId: {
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
    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    status: {
      type: String,
      enum: ['open', 'in-progress', 'resolved', 'escalated'],
      default: 'open',
      index: true,
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium',
      index: true,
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

export const Ticket = mongoose.model<ITicket>('Ticket', ticketSchema)
