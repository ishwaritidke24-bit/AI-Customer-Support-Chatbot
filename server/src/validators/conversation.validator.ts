import { z } from 'zod'

export const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, 'Invalid resource ID format')

export const conversationIdParamSchema = z.object({
  id: objectIdSchema,
})

export const createConversationSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  channel: z.enum(['web', 'email', 'api']).optional().default('web'),
  initialMessage: z.string().trim().min(1).max(8000).optional(),
})

export const updateConversationSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  status: z.enum(['active', 'resolved', 'escalated', 'archived']).optional(),
  assignedAgentId: objectIdSchema.nullable().optional(),
})

export const createMessageSchema = z.object({
  content: z.string().trim().min(1, 'Message content is required').max(8000),
  senderType: z.enum(['customer', 'assistant', 'agent', 'system']).optional(),
  citations: z.array(z.string().trim().min(1)).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
})

export const aiReplySchema = z.object({
  message: z.string().trim().min(1, 'Message is required').max(4000),
})
