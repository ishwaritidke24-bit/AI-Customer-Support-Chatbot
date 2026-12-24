import { KnowledgeArticle, type IKnowledgeArticle } from '../models/KnowledgeArticle.js'

export interface RetrievedArticle {
  articleId: string
  title: string
  slug: string
  category: string
  content: string
  score: number
  injectionSuspected: boolean
}

export interface RetrievalResult {
  method: 'mongodb-text-search' | 'mongodb-keyword-fallback'
  articles: RetrievedArticle[]
}

const INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /disregard\s+(all\s+)?(prior|above|system)\s+instructions/i,
  /system\s*prompt/i,
  /you\s+are\s+now\s+/i,
  /act\s+as\s+a\s+/i,
  /<\/?(system|instruction|prompt|evidence_document)>/i,
]

export function detectPromptInjection(text: string): boolean {
  return INJECTION_PATTERNS.some((pattern) => pattern.test(text))
}

/**
 * Neutralizes XML-like delimiter tags inside untrusted knowledge-base content
 * so article text cannot break out of <evidence_document> boundaries.
 */
export function sanitizeEvidenceContent(content: string): string {
  return content
    .replace(/<\/?evidence_document[^>]*>/gi, '[REDACTED_TAG]')
    .replace(/<\/?system[^>]*>/gi, '[REDACTED_TAG]')
    .replace(/<\/?instruction[^>]*>/gi, '[REDACTED_TAG]')
    .trim()
}

function tokenizeQuery(query: string): string[] {
  return query
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length >= 3)
    .slice(0, 8)
}

function mapArticle(doc: IKnowledgeArticle, score: number): RetrievedArticle {
  const injectionSuspected = detectPromptInjection(doc.content) || detectPromptInjection(doc.title)
  return {
    articleId: doc._id.toString(),
    title: doc.title,
    slug: doc.slug,
    category: doc.category,
    content: sanitizeEvidenceContent(doc.content),
    score,
    injectionSuspected,
  }
}

/**
 * Retrieves and ranks published KnowledgeArticle documents using MongoDB $text search,
 * falling back to tokenized keyword matching when $text yields no hits.
 * Designed behind a clean RetrievalResult interface so vector/embedding search can replace it later.
 */
export async function retrieveRelevantArticles(
  query: string,
  limit = 4
): Promise<RetrievalResult> {
  const trimmed = query.trim()
  if (!trimmed) {
    return { method: 'mongodb-text-search', articles: [] }
  }

  try {
    const textMatches = await KnowledgeArticle.find(
      { isPublished: true, $text: { $search: trimmed } },
      { score: { $meta: 'textScore' } }
    )
      .sort({ score: { $meta: 'textScore' } })
      .limit(limit)

    if (textMatches.length > 0) {
      const articles = textMatches.map((doc) => {
        const rawScore = Number(doc.get('score') ?? 0)
        return mapArticle(doc, Number.isFinite(rawScore) ? rawScore : 1)
      })
      return { method: 'mongodb-text-search', articles }
    }
  } catch {
    // Fall through to tokenized keyword fallback if text index is not yet built
  }

  // Fallback to tokenized regex matching for partial or hyphenated queries
  const tokens = tokenizeQuery(trimmed)
  if (tokens.length === 0) {
    return { method: 'mongodb-keyword-fallback', articles: [] }
  }

  const regexes = tokens.map((t) => new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'))
  const candidates = await KnowledgeArticle.find({
    isPublished: true,
    $or: [{ title: { $in: regexes } }, { content: { $in: regexes } }, { tags: { $in: regexes } }],
  }).limit(limit * 2)

  const ranked = candidates
    .map((doc) => {
      const haystack = `${doc.title} ${doc.tags.join(' ')} ${doc.content}`.toLowerCase()
      const hits = tokens.reduce((acc, token) => acc + (haystack.includes(token) ? 1 : 0), 0)
      return { doc, score: hits / tokens.length }
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((item) => mapArticle(item.doc, item.score))

  return { method: 'mongodb-keyword-fallback', articles: ranked }
}
