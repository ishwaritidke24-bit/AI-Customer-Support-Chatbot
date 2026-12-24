import { z } from 'zod'
import { objectIdSchema } from './conversation.validator.js'

export const articleIdParamSchema = z.object({
  id: objectIdSchema,
})

export const createArticleSchema = z.object({
  title: z.string().trim().min(3, 'Title is required').max(200),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, 'Slug must contain lowercase letters, numbers, and hyphens')
    .optional(),
  content: z.string().trim().min(10, 'Content is required').max(50000),
  category: z.string().trim().min(2, 'Category is required').max(100),
  tags: z.array(z.string().trim().min(1)).optional().default([]),
  isPublished: z.boolean().optional().default(true),
  metadata: z
    .object({
      sourceUrl: z.string().url().optional(),
      version: z.string().optional(),
      embeddingReady: z.boolean().optional(),
      chunkCount: z.number().int().nonnegative().optional(),
    })
    .optional(),
})

export const updateArticleSchema = createArticleSchema.partial()

export const articleQuerySchema = z.object({
  category: z.string().trim().optional(),
  q: z.string().trim().optional(),
  published: z
    .enum(['true', 'false'])
    .transform((val) => val === 'true')
    .optional(),
})
