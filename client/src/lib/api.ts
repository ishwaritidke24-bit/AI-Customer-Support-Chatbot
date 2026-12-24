export type UserRole = 'customer' | 'agent' | 'admin'
export type ConversationStatus = 'active' | 'resolved' | 'escalated' | 'archived'
export type MessageSenderType = 'customer' | 'assistant' | 'agent' | 'system'
export type TicketStatus = 'open' | 'in-progress' | 'resolved' | 'escalated'
export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent'
export type EvidenceStatus = 'sufficient' | 'partial' | 'insufficient' | 'unavailable'

export interface UserProfile {
  _id: string
  name: string
  email: string
  role: UserRole
  createdAt?: string
}

export interface ConversationRecord {
  _id: string
  userId: string
  assignedAgentId?: string | null
  title: string
  channel: 'web' | 'email' | 'api'
  status: ConversationStatus
  lastMessageAt: string
  createdAt: string
}

export interface CitationItem {
  articleId: string
  title: string
}

export interface MessageRecord {
  _id: string
  conversationId: string
  senderId?: string | null
  senderType: MessageSenderType
  content: string
  citations: string[]
  metadata?: {
    citations?: CitationItem[]
    evidenceStatus?: EvidenceStatus
    recommendEscalation?: boolean
    retrievalMethod?: string
  }
  createdAt: string
}

export interface GroundedAIResponse {
  answer: string
  citations: CitationItem[]
  evidenceStatus: EvidenceStatus
  recommendEscalation: boolean
  retrievalMethod: string
}

export interface TicketRecord {
  _id: string
  ticketNumber: string
  conversationId: string
  requesterId: string
  assignedAgentId?: string | null
  subject: string
  description: string
  category: string
  status: TicketStatus
  priority: TicketPriority
  createdAt: string
  updatedAt: string
}

export interface KnowledgeArticleRecord {
  _id: string
  title: string
  slug: string
  content: string
  category: string
  tags: string[]
  isPublished: boolean
  createdAt: string
  updatedAt: string
}

export class ApiClientError extends Error {
  public readonly statusCode: number
  public readonly details?: unknown

  constructor(statusCode: number, message: string, details?: unknown) {
    super(message)
    this.statusCode = statusCode
    this.details = details
    this.name = 'ApiClientError'
  }
}

const API_BASE_URL =
  import.meta.env.VITE_API_URL?.replace(/\/+$/, '') || 'http://localhost:5000/api/v1'

let authToken: string | null = null
let unauthorizedHandler: (() => void) | null = null

export function setApiToken(token: string | null): void {
  authToken = token
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers)
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json')
  }
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`)
  }

  let res: Response
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    })
  } catch {
    throw new ApiClientError(0, 'Unable to reach the Kairo API server. Please check your connection.')
  }

  const json = await res.json().catch(() => ({}))

  if (!res.ok) {
    if (res.status === 401 && authToken) {
      unauthorizedHandler?.()
    }
    throw new ApiClientError(
      res.status,
      typeof json?.message === 'string' ? json.message : `Request failed (${res.status})`,
      json?.details
    )
  }

  return json.data as T
}

export const authApi = {
  register(payload: { name: string; email: string; password: string }) {
    return request<{ user: UserProfile; token: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  login(payload: { email: string; password: string }) {
    return request<{ user: UserProfile; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  me() {
    return request<{ user: UserProfile }>('/auth/me')
  },
}

export const conversationsApi = {
  list() {
    return request<{ conversations: ConversationRecord[] }>('/conversations')
  },
  create(payload: { title: string; channel?: 'web' | 'email' | 'api'; initialMessage?: string }) {
    return request<{ conversation: ConversationRecord; initialMessage?: MessageRecord }>(
      '/conversations',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    )
  },
  getById(id: string) {
    return request<{ conversation: ConversationRecord; messages: MessageRecord[] }>(
      `/conversations/${id}`
    )
  },
  update(
    id: string,
    payload: { title?: string; status?: ConversationStatus; assignedAgentId?: string | null }
  ) {
    return request<{ conversation: ConversationRecord }>(`/conversations/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },
  remove(id: string) {
    return request<{ message?: string }>(`/conversations/${id}`, {
      method: 'DELETE',
    })
  },
  aiReply(id: string, message: string) {
    return request<{
      conversation?: ConversationRecord
      userMessage: MessageRecord
      assistantMessage: MessageRecord
      aiResponse: GroundedAIResponse
    }>(`/conversations/${id}/ai-reply`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    })
  },
}

export const ticketsApi = {
  list(params?: { status?: TicketStatus; priority?: TicketPriority }) {
    const qs = new URLSearchParams()
    if (params?.status) qs.set('status', params.status)
    if (params?.priority) qs.set('priority', params.priority)
    const query = qs.toString()
    return request<{ tickets: TicketRecord[] }>(`/tickets${query ? `?${query}` : ''}`)
  },
  create(payload: {
    conversationId: string
    subject: string
    description: string
    category: string
    priority?: TicketPriority
  }) {
    return request<{ ticket: TicketRecord }>('/tickets', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  update(
    id: string,
    payload: { status?: TicketStatus; priority?: TicketPriority; category?: string }
  ) {
    return request<{ ticket: TicketRecord }>(`/tickets/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },
}

export const knowledgeApi = {
  list(params?: { q?: string; category?: string }) {
    const qs = new URLSearchParams()
    if (params?.q) qs.set('q', params.q)
    if (params?.category) qs.set('category', params.category)
    const query = qs.toString()
    return request<{ articles: KnowledgeArticleRecord[] }>(
      `/knowledge${query ? `?${query}` : ''}`
    )
  },
  getById(id: string) {
    return request<{ article: KnowledgeArticleRecord }>(`/knowledge/${id}`)
  },
  create(payload: {
    title: string
    content: string
    category: string
    tags?: string[]
  }) {
    return request<{ article: KnowledgeArticleRecord }>('/knowledge', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
}
