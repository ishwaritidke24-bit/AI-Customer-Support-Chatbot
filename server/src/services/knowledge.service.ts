import type { AuthUser } from '../middleware/auth.js'
import { KnowledgeArticle, type IKnowledgeArticle } from '../models/KnowledgeArticle.js'
import { ApiError } from '../utils/ApiError.js'

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
}

export async function createArticle(
  actor: AuthUser,
  input: {
    title: string
    slug?: string
    content: string
    category: string
    tags?: string[]
    isPublished?: boolean
    metadata?: {
      sourceUrl?: string
      version?: string
      embeddingReady?: boolean
      chunkCount?: number
    }
  }
): Promise<IKnowledgeArticle> {
  const slug = input.slug ?? slugify(input.title)
  const existing = await KnowledgeArticle.findOne({ slug })
  if (existing) {
    throw new ApiError(409, `Knowledge article with slug "${slug}" already exists`)
  }

  return KnowledgeArticle.create({
    title: input.title,
    slug,
    content: input.content,
    category: input.category,
    tags: input.tags ?? [],
    isPublished: input.isPublished ?? true,
    authorId: actor.id,
    metadata: {
      sourceUrl: input.metadata?.sourceUrl,
      version: input.metadata?.version ?? '1.0.0',
      embeddingReady: input.metadata?.embeddingReady ?? false,
      chunkCount: input.metadata?.chunkCount ?? 0,
    },
  })
}

export async function listArticles(filters: {
  category?: string
  q?: string
  published?: boolean
}): Promise<IKnowledgeArticle[]> {
  const query: Record<string, unknown> = {}
  if (filters.category) query.category = filters.category
  if (filters.published !== undefined) query.isPublished = filters.published
  if (filters.q) {
    const escaped = filters.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    query.$or = [
      { title: { $regex: escaped, $options: 'i' } },
      { content: { $regex: escaped, $options: 'i' } },
      { tags: { $regex: escaped, $options: 'i' } },
    ]
  }

  return KnowledgeArticle.find(query).sort({ updatedAt: -1 })
}

export async function getArticleById(
  articleId: string,
  includeUnpublished = false
): Promise<IKnowledgeArticle> {
  const article = await KnowledgeArticle.findById(articleId)
  if (!article || (!includeUnpublished && !article.isPublished)) {
    throw new ApiError(404, 'Knowledge article not found')
  }
  return article
}

export async function updateArticle(
  articleId: string,
  updates: Partial<{
    title: string
    slug: string
    content: string
    category: string
    tags: string[]
    isPublished: boolean
    metadata: {
      sourceUrl?: string
      version?: string
      embeddingReady?: boolean
      chunkCount?: number
    }
  }>
): Promise<IKnowledgeArticle> {
  const article = await KnowledgeArticle.findById(articleId)
  if (!article) {
    throw new ApiError(404, 'Knowledge article not found')
  }

  if (updates.title !== undefined) article.title = updates.title
  if (updates.slug !== undefined) article.slug = updates.slug
  if (updates.content !== undefined) article.content = updates.content
  if (updates.category !== undefined) article.category = updates.category
  if (updates.tags !== undefined) article.tags = updates.tags
  if (updates.isPublished !== undefined) article.isPublished = updates.isPublished
  if (updates.metadata !== undefined) {
    article.metadata = {
      ...article.metadata,
      ...updates.metadata,
    }
  }

  await article.save()
  return article
}

export async function deleteArticle(articleId: string): Promise<void> {
  const deleted = await KnowledgeArticle.findByIdAndDelete(articleId)
  if (!deleted) {
    throw new ApiError(404, 'Knowledge article not found')
  }
}
