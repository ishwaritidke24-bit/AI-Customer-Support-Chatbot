import { useEffect, useState } from 'react'
import { BookOpen, Plus, Search } from 'lucide-react'
import {
  ApiClientError,
  knowledgeApi,
  type KnowledgeArticleRecord,
  type UserRole,
} from '../../lib/api'

interface KnowledgePanelProps {
  userRole: UserRole
}

export function KnowledgePanel({ userRole }: KnowledgePanelProps) {
  const [articles, setArticles] = useState<KnowledgeArticleRecord[]>([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [showCreate, setShowCreate] = useState(false)
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('general')
  const [content, setContent] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const canManage = userRole === 'agent' || userRole === 'admin'

  const fetchArticles = async (search?: string) => {
    setLoading(true)
    setError(null)
    try {
      const res = await knowledgeApi.list(search ? { q: search } : undefined)
      setArticles(res.articles)
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load knowledge base')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false

    knowledgeApi
      .list()
      .then((res) => {
        if (!cancelled) setArticles(res.articles)
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof ApiClientError ? err.message : 'Failed to load knowledge base'
          )
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    void fetchArticles(query.trim())
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitting) return
    setSubmitting(true)
    setError(null)

    try {
      const res = await knowledgeApi.create({
        title: title.trim(),
        category: category.trim(),
        content: content.trim(),
      })
      setArticles((prev) => [res.article, ...prev])
      setTitle('')
      setContent('')
      setShowCreate(false)
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to publish article')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between border-b border-[#27272A] pb-3 font-mono text-xs">
        <span className="uppercase tracking-[0.14em] text-[#FF4D1C]">
          Knowledge Base ({articles.length})
        </span>
        {canManage && (
          <button
            type="button"
            onClick={() => setShowCreate((prev) => !prev)}
            className="inline-flex items-center gap-1 border border-[#27272A] px-2.5 py-1 text-[11px] uppercase text-[#F4F3EF] hover:border-[#FF4D1C] cursor-pointer"
          >
            <Plus className="h-3 w-3" aria-hidden="true" />
            <span>{showCreate ? 'Cancel' : 'Add Article'}</span>
          </button>
        )}
      </div>

      <form onSubmit={handleSearch} className="mt-3 flex gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search KB articles..."
          aria-label="Search knowledge base articles"
          className="flex-1 bg-[#09090B] border border-[#27272A] px-3 py-1.5 text-xs text-[#F4F3EF] placeholder:text-[#71717A] focus:outline-none focus:border-[#FF4D1C]"
        />
        <button
          type="submit"
          aria-label="Run knowledge base search"
          className="border border-[#27272A] bg-[#09090B] px-3 py-1.5 text-[#F4F3EF] hover:border-[#FF4D1C] cursor-pointer"
        >
          <Search className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </form>

      {error && (
        <div
          role="alert"
          className="mt-3 border border-[#FF4D1C] bg-[#FF4D1C]/10 px-3 py-2 font-mono text-[11px] text-[#FF4D1C]"
        >
          {error}
        </div>
      )}

      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="mt-3 border border-[#27272A] bg-[#09090B] p-3.5 space-y-2.5"
        >
          <input
            type="text"
            required
            minLength={3}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Article title"
            aria-label="Article title"
            className="w-full bg-[#141418] border border-[#27272A] px-3 py-1.5 text-xs text-[#F4F3EF]"
          />
          <input
            type="text"
            required
            minLength={2}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Category"
            aria-label="Article category"
            className="w-full bg-[#141418] border border-[#27272A] px-3 py-1.5 text-xs text-[#F4F3EF]"
          />
          <textarea
            required
            minLength={10}
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Article content..."
            aria-label="Article content"
            className="w-full bg-[#141418] border border-[#27272A] px-3 py-1.5 text-xs text-[#F4F3EF]"
          />
          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-[#FF4D1C] py-2 font-mono text-xs uppercase text-[#09090B] font-semibold cursor-pointer"
          >
            {submitting ? 'Publishing...' : 'Publish Article'}
          </button>
        </form>
      )}

      <div className="mt-3 flex-1 overflow-y-auto space-y-2.5 max-h-[300px]">
        {loading ? (
          <div className="font-mono text-xs text-[#A1A1AA]">Loading articles...</div>
        ) : articles.length === 0 ? (
          <div className="border border-[#27272A] bg-[#09090B] p-4 font-mono text-xs text-[#71717A] flex items-center gap-2">
            <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>No knowledge articles found.</span>
          </div>
        ) : (
          articles.map((article) => (
            <div key={article._id} className="border border-[#27272A] bg-[#09090B] p-3">
              <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-[#00E5FF] uppercase">
                <span>{article.category}</span>
                <span className="text-[#71717A]">{article.slug}</span>
              </div>
              <div className="mt-1 text-xs font-semibold text-[#F4F3EF]">{article.title}</div>
              <p className="mt-1 text-xs text-[#A1A1AA] line-clamp-2">{article.content}</p>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
