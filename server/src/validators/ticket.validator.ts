import { z } from 'zod'
import { objectIdSchema } from './conversation.validator.js'

export const ticketIdParamSchema = z.object({
  id: objectIdSchema,
})

export const createTicketSchema = z.object({
  conversationId: objectIdSchema,
  subject: z.string().trim().min(3, 'Subject is required').max(200),
  description: z.string().trim().min(5, 'Description is required').max(5000),
  category: z.string().trim().min(2).max(100),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional().default('medium'),
})

export const updateTicketSchema = z.object({
  status: z.enum(['open', 'in-progress', 'resolved', 'escalated']).optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
  category: z.string().trim().min(2).max(100).optional(),
  assignedAgentId: objectIdSchema.nullable().optional(),
})

export const assignTicketSchema = z.object({
  agentId: objectIdSchema,
})

export const ticketQuerySchema = z.object({
  status: z.enum(['open', 'in-progress', 'resolved', 'escalated']).optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
})
