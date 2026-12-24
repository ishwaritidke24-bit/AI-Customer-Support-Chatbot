import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  Bot,
  FileCode2,
  MessageSquarePlus,
  Send,
  User,
  UserCheck,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'
import {
  ApiClientError,
  conversationsApi,
  knowledgeApi,
  ticketsApi,
  type CitationItem,
  type ConversationRecord,
  type EvidenceStatus,
  type KnowledgeArticleRecord,
  type MessageRecord,
  type TicketRecord,
} from '../../lib/api'
import { SectionIndex } from '../ui/SectionIndex'
import { AuthPanel } from '../workbench/AuthPanel'
import { KnowledgePanel } from '../workbench/KnowledgePanel'
import { TicketsPanel } from '../workbench/TicketsPanel'

const SUGGESTED_PROMPTS = [
  'How can you help me?',
  'What services do you support?',
  'I have a problem with my account.',
  'I need help with something.',
]

function getAnswerSourceLabel(status?: EvidenceStatus): string | null {
  switch (status) {
    case 'sufficient':
      return 'Answer based on help info'
    case 'partial':
      return 'Partially covered by help info'
    case 'insufficient':
    case 'unavailable':
      return "Couldn't find a reliable answer"
    default:
      return null
  }
}

function getEvidenceBadgeClass(status?: EvidenceStatus): string {
  switch (status) {
    case 'sufficient':
      return 'bg-[#00E5FF]/20 text-[#00E5FF] border border-[#00E5FF]/40'
    case 'partial':
      return 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
    case 'insufficient':
    case 'unavailable':
      return 'bg-[#FF4D1C]/20 text-[#FF4D1C] border border-[#FF4D1C]/40'
    default:
      return 'bg-[#27272A] text-[#A1A1AA]'
  }
}

export function InteractiveDemoSection() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth()
  const reducedMotion = usePrefersReducedMotion()

  const [conversations, setConversations] = useState<ConversationRecord[]>([])
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null)
  const [messages, setMessages] = useState<MessageRecord[]>([])
  const [tickets, setTickets] = useState<TicketRecord[]>([])
  const [inspectorTab, setInspectorTab] = useState<'tickets' | 'knowledge'>('tickets')

  const [loadingConversations, setLoadingConversations] = useState(false)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [loadingTickets, setLoadingTickets] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [creatingConv, setCreatingConv] = useState(false)
  const [escalating, setEscalating] = useState(false)

  const [inputValue, setInputValue] = useState('')
  const [newConvTitle, setNewConvTitle] = useState('')
  const [showNewConvForm, setShowNewConvForm] = useState(false)
  const [errorBanner, setErrorBanner] = useState<string | null>(null)
  const [inspectedArticle, setInspectedArticle] = useState<KnowledgeArticleRecord | null>(null)

  const isSendingRef = useRef(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (typeof messagesEndRef.current?.scrollIntoView === 'function') {
      messagesEndRef.current.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'nearest',
      })
    }
  }, [messages.length, isSending, reducedMotion])

  const loadConversationMessages = useCallback(async (convId: string) => {
    setLoadingMessages(true)
    setErrorBanner(null)
    try {
      const res = await conversationsApi.getById(convId)
      setMessages(res.messages)
    } catch (err) {
      setErrorBanner(
        err instanceof ApiClientError ? err.message : 'Failed to load conversation messages'
      )
    } finally {
      setLoadingMessages(false)
    }
  }, [])

  useEffect(() => {
    if (!isAuthenticated) {
      return
    }

    let cancelled = false

    Promise.all([conversationsApi.list(), ticketsApi.list()])
      .then(async ([convRes, ticketRes]) => {
        if (cancelled) return
        setConversations(convRes.conversations)
        setTickets(ticketRes.tickets)

        if (convRes.conversations.length > 0) {
          const firstId = convRes.conversations[0]._id
          setActiveConversationId(firstId)
          const msgRes = await conversationsApi.getById(firstId)
          if (!cancelled) {
            setMessages(msgRes.messages)
          }
        } else {
          setActiveConversationId(null)
          setMessages([])
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorBanner(
            err instanceof ApiClientError ? err.message : 'Failed to load workspace data'
          )
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingConversations(false)
          setLoadingTickets(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [isAuthenticated])

  const handleSelectConversation = async (convId: string) => {
    setActiveConversationId(convId)
    await loadConversationMessages(convId)
  }

  const handleCreateConversation = async (e: React.FormEvent) => {
    e.preventDefault()
    const title = newConvTitle.trim() || 'Support Request'
    if (creatingConv) return
    setCreatingConv(true)
    setErrorBanner(null)

    try {
      const res = await conversationsApi.create({ title, channel: 'web' })
      setConversations((prev) => [res.conversation, ...prev])
      setActiveConversationId(res.conversation._id)
      setMessages([])
      setNewConvTitle('')
      setShowNewConvForm(false)
    } catch (err) {
      setErrorBanner(
        err instanceof ApiClientError ? err.message : 'Failed to create conversation'
      )
    } finally {
      setCreatingConv(false)
    }
  }

  const sendTextMessage = async (rawText: string) => {
    const trimmed = rawText.trim()
    if (!trimmed || isSendingRef.current) return

    isSendingRef.current = true
    setIsSending(true)
    setErrorBanner(null)

    try {
      let targetConversationId = activeConversationId

      if (!targetConversationId) {
        const created = await conversationsApi.create({
          title: trimmed.slice(0, 60),
          channel: 'web',
        })
        targetConversationId = created.conversation._id
        setConversations((prev) => [created.conversation, ...prev])
        setActiveConversationId(targetConversationId)
      }

      setInputValue('')
      const res = await conversationsApi.aiReply(targetConversationId, trimmed)
      setMessages((prev) => [...prev, res.userMessage, res.assistantMessage])
    } catch (err) {
      setInputValue(trimmed)
      setErrorBanner(
        err instanceof ApiClientError ? err.message : 'Unable to send your message right now.'
      )
    } finally {
      isSendingRef.current = false
      setIsSending(false)
    }
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    await sendTextMessage(inputValue)
  }

  const handleEscalateConversation = async () => {
    if (!activeConversationId || escalating) return
    setEscalating(true)
    setErrorBanner(null)

    try {
      const activeConv = conversations.find((c) => c._id === activeConversationId)
      const ticketRes = await ticketsApi.create({
        conversationId: activeConversationId,
        subject: `Escalation: ${activeConv?.title ?? 'Customer Support Request'}`,
        description:
          messages.length > 0
            ? `Escalated from live conversation. Last message: "${messages[messages.length - 1].content.slice(0, 240)}"`
            : 'Customer requested escalation to a human support specialist.',
        category: 'escalation',
        priority: 'high',
      })

      await conversationsApi.update(activeConversationId, { status: 'escalated' })
      setConversations((prev) =>
        prev.map((c) =>
          c._id === activeConversationId ? { ...c, status: 'escalated' } : c
        )
      )
      setTickets((prev) => [ticketRes.ticket, ...prev])
      setInspectorTab('tickets')
    } catch (err) {
      setErrorBanner(
        err instanceof ApiClientError ? err.message : 'Failed to escalate conversation'
      )
    } finally {
      setEscalating(false)
    }
  }

  const handleSelectCitation = async (articleId: string) => {
    setErrorBanner(null)
    try {
      const res = await knowledgeApi.getById(articleId)
      setInspectedArticle(res.article)
      setInspectorTab('knowledge')
    } catch (err) {
      setErrorBanner(
        err instanceof ApiClientError ? err.message : 'Failed to load cited article'
      )
    }
  }

  const lastAssistantMessage = [...messages]
    .reverse()
    .find((m) => m.senderType === 'assistant')
  const showEscalationBanner = Boolean(lastAssistantMessage?.metadata?.recommendEscalation)

  return (
    <section
      id="demo"
      className="relative bg-[#F4F3EF] text-[#09090B] bg-grid-light border-t border-[#D4D3CE] py-28 sm:py-36"
    >
      <div className="mx-auto max-w-[1440px] px-6 md:px-12">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <SectionIndex index="06" label="Ask for Help" theme="light" />
            <h2 className="mt-8 text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-[-0.03em] leading-[1.02]">
              Chat with our support{' '}
              <span className="font-serif italic font-normal text-[#FF4D1C]">
                assistant.
              </span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="border border-[#09090B] bg-[#09090B] px-4 py-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[#F4F3EF]">
              {isAuthenticated && user
                ? `Signed in as ${user.name}`
                : 'Sign in below to start chatting'}
            </div>
          </div>
        </div>

        {/* Workbench Container */}
        <div className="mt-10 border border-[#09090B] bg-[#09090B] text-[#F4F3EF] shadow-[10px_10px_0px_#FF4D1C]">
          {authLoading ? (
            <div className="p-12 text-center font-mono text-xs text-[#A1A1AA]">
              Verifying session...
            </div>
          ) : !isAuthenticated ? (
            <AuthPanel />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Left: Conversation Thread */}
              <div className="lg:col-span-7 flex flex-col border-b lg:border-b-0 lg:border-r border-[#27272A] min-h-[420px] lg:min-h-[540px] max-h-[580px]">
                {/* Conversation Controls Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#27272A] px-4 sm:px-5 py-3.5 font-mono text-xs">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span className="h-2 w-2 rounded-full bg-[#00E5FF] shrink-0" aria-hidden="true" />
                    <label htmlFor="conversation-select" className="sr-only">
                      Select conversation
                    </label>
                    <select
                      id="conversation-select"
                      value={activeConversationId ?? ''}
                      disabled={loadingConversations || conversations.length === 0}
                      onChange={(e) => void handleSelectConversation(e.target.value)}
                      className="bg-[#141418] border border-[#27272A] px-3 py-1.5 text-xs text-[#F4F3EF] min-w-0 flex-1 sm:max-w-[240px] truncate focus:outline-none focus:border-[#FF4D1C]"
                    >
                      {conversations.length === 0 ? (
                        <option value="">Start a new chat</option>
                      ) : (
                        conversations.map((conv) => (
                          <option key={conv._id} value={conv._id}>
                            {conv.title}
                          </option>
                        ))
                      )}
                    </select>

                    <button
                      type="button"
                      onClick={() => setShowNewConvForm((prev) => !prev)}
                      className="inline-flex items-center gap-1 border border-[#27272A] px-2.5 py-1.5 text-[11px] uppercase text-[#F4F3EF] hover:border-[#FF4D1C] cursor-pointer"
                    >
                      <MessageSquarePlus className="h-3.5 w-3.5 text-[#FF4D1C]" aria-hidden="true" />
                      <span>New Chat</span>
                    </button>
                  </div>

                  {activeConversationId && (
                    <button
                      type="button"
                      onClick={() => void handleEscalateConversation()}
                      disabled={escalating || isSending}
                      className="inline-flex items-center gap-1.5 border border-[#FF4D1C]/60 px-3 py-1.5 text-[11px] uppercase tracking-[0.12em] text-[#FF4D1C] hover:bg-[#FF4D1C] hover:text-[#09090B] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <UserCheck className="h-3 w-3" aria-hidden="true" />
                      <span>{escalating ? 'Creating Request...' : 'Get More Help'}</span>
                    </button>
                  )}
                </div>

                {showNewConvForm && (
                  <form
                    onSubmit={handleCreateConversation}
                    className="border-b border-[#27272A] bg-[#141418] px-5 py-3 flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={newConvTitle}
                      onChange={(e) => setNewConvTitle(e.target.value)}
                      placeholder="Conversation title (e.g. Webhook 429 errors)"
                      aria-label="New conversation title"
                      className="flex-1 bg-[#09090B] border border-[#27272A] px-3 py-1.5 text-xs text-[#F4F3EF] focus:outline-none focus:border-[#FF4D1C]"
                    />
                    <button
                      type="submit"
                      disabled={creatingConv}
                      className="bg-[#FF4D1C] px-3.5 py-1.5 font-mono text-[11px] uppercase text-[#09090B] font-semibold cursor-pointer"
                    >
                      {creatingConv ? 'Creating...' : 'Create'}
                    </button>
                  </form>
                )}

                {errorBanner && (
                  <div
                    role="alert"
                    className="border-b border-[#FF4D1C] bg-[#FF4D1C]/10 px-5 py-2.5 font-mono text-xs text-[#FF4D1C] flex items-center justify-between gap-3"
                  >
                    <span>{errorBanner}</span>
                    <button
                      type="button"
                      onClick={() => setErrorBanner(null)}
                      className="underline text-[11px] cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                )}

                {/* Messages */}
                <div
                  role="log"
                  aria-live="polite"
                  aria-relevant="additions"
                  aria-busy={isSending || loadingMessages}
                  aria-label="Conversation transcript"
                  className="flex-1 overflow-y-auto p-6 space-y-5"
                >
                  {loadingMessages ? (
                    <div className="font-mono text-xs text-[#A1A1AA]">
                      Loading chat history...
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="space-y-4">
                      <div className="flex gap-3.5 justify-start">
                        <div
                          className="h-8 w-8 shrink-0 border border-[#FF4D1C] bg-[#FF4D1C]/10 flex items-center justify-center text-[#FF4D1C]"
                          aria-hidden="true"
                        >
                          <Bot className="h-4 w-4" />
                        </div>
                        <div className="max-w-[88%] sm:max-w-[82%] border border-[#27272A] bg-[#141418] p-4 text-sm text-[#F4F3EF] leading-relaxed">
                          <div className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#71717A]">
                            Kairo Assistant
                          </div>
                          <p>
                            Hi! 👋 I&apos;m your support assistant. Tell me what you need help
                            with, and I&apos;ll do my best to find an answer.
                          </p>
                        </div>
                      </div>

                      <div className="pl-11 flex flex-wrap gap-2">
                        {SUGGESTED_PROMPTS.map((prompt) => (
                          <button
                            key={prompt}
                            type="button"
                            disabled={isSending}
                            onClick={() => void sendTextMessage(prompt)}
                            className="border border-[#27272A] bg-[#141418] px-3 py-1.5 text-xs text-[#D4D4D8] hover:border-[#FF4D1C] hover:text-[#F4F3EF] transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {prompt}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isUser = msg.senderType === 'customer'
                      const citations: CitationItem[] = msg.metadata?.citations ?? []
                      const evidenceStatus = msg.metadata?.evidenceStatus
                      const sourceLabel = getAnswerSourceLabel(evidenceStatus)
                      const isGreetingOnly = msg.metadata?.retrievalMethod === 'conversational-intent'

                      return (
                        <div
                          key={msg._id}
                          className={`flex gap-3.5 ${isUser ? 'justify-end' : 'justify-start'}`}
                        >
                          {!isUser && (
                            <div
                              className="h-8 w-8 shrink-0 border border-[#FF4D1C] bg-[#FF4D1C]/10 flex items-center justify-center text-[#FF4D1C]"
                              aria-hidden="true"
                            >
                              <Bot className="h-4 w-4" />
                            </div>
                          )}

                          <div
                            className={`max-w-[88%] sm:max-w-[82%] border p-4 text-sm leading-relaxed ${
                              isUser
                                ? 'border-[#F4F3EF] bg-[#F4F3EF] text-[#09090B]'
                                : 'border-[#27272A] bg-[#141418] text-[#F4F3EF]'
                            }`}
                          >
                            <div
                              className={`mb-1.5 flex items-center justify-between gap-4 font-mono text-[10px] uppercase tracking-[0.12em] ${
                                isUser ? 'text-[#52525B]' : 'text-[#71717A]'
                              }`}
                            >
                              <span>{isUser ? 'You' : 'Kairo AI'}</span>
                              <span>
                                {new Date(msg.createdAt).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </div>
                            <p className="whitespace-pre-line">{msg.content}</p>

                            {!isUser && !isGreetingOnly && sourceLabel && (
                              <div className="mt-3 flex flex-wrap items-center gap-2">
                                <span
                                  className={`px-2 py-0.5 font-mono text-[10px] uppercase ${getEvidenceBadgeClass(
                                    evidenceStatus
                                  )}`}
                                >
                                  {sourceLabel}
                                </span>
                              </div>
                            )}

                            {!isUser && citations.length > 0 && (
                              <div className="mt-2.5 flex flex-wrap gap-2">
                                {citations.map((c) => (
                                  <button
                                    key={c.articleId}
                                    type="button"
                                    onClick={() => void handleSelectCitation(c.articleId)}
                                    className="inline-flex items-center gap-1.5 border border-[#00E5FF]/30 bg-[#00E5FF]/10 px-2.5 py-1 font-mono text-[11px] text-[#00E5FF] hover:bg-[#00E5FF]/20 transition-colors cursor-pointer"
                                  >
                                    <FileCode2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                                    <span>Source: {c.title}</span>
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>

                          {isUser && (
                            <div
                              className="h-8 w-8 shrink-0 border border-[#27272A] bg-[#141418] flex items-center justify-center text-[#F4F3EF]"
                              aria-hidden="true"
                            >
                              <User className="h-4 w-4" />
                            </div>
                          )}
                        </div>
                      )
                    })
                  )}

                  {isSending && (
                    <div className="flex items-center gap-2 font-mono text-xs text-[#A1A1AA]">
                      <span
                        className={`h-2 w-2 bg-[#FF4D1C] ${
                          reducedMotion ? '' : 'animate-ping'
                        }`}
                        aria-hidden="true"
                      />
                      <span>Retrieving knowledge &amp; generating grounded reply...</span>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {showEscalationBanner && (
                  <div className="border-t border-[#FF4D1C]/50 bg-[#FF4D1C]/10 px-5 py-2.5 flex items-center justify-between gap-3 font-mono text-xs">
                    <span className="flex items-center gap-2 text-[#FF4D1C]">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Need extra help? You can raise a support request.</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleEscalateConversation()}
                      disabled={escalating}
                      className="border border-[#FF4D1C] px-2.5 py-1 text-[11px] uppercase text-[#F4F3EF] hover:bg-[#FF4D1C] hover:text-[#09090B] cursor-pointer whitespace-nowrap"
                    >
                      {escalating ? 'Submitting...' : 'Raise a Support Request'}
                    </button>
                  </div>
                )}

                {/* Input Bar */}
                <form
                  onSubmit={handleSendMessage}
                  className="border-t border-[#27272A] p-4 flex items-center gap-3 bg-[#09090B]"
                >
                  <input
                    type="text"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    placeholder="Ask a support question..."
                    aria-label="Send a customer support message"
                    className="flex-1 bg-[#141418] border border-[#27272A] px-4 py-3 text-sm text-[#F4F3EF] placeholder:text-[#71717A] focus:outline-none focus:border-[#FF4D1C]"
                  />
                  <button
                    type="submit"
                    disabled={isSending || !inputValue.trim()}
                    className="inline-flex items-center gap-2 bg-[#FF4D1C] px-5 py-3 font-mono text-xs uppercase tracking-[0.14em] text-[#09090B] font-semibold hover:bg-[#F4F3EF] transition-colors disabled:opacity-40 cursor-pointer"
                  >
                    <span>{isSending ? 'Sending...' : 'Send'}</span>
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </form>
              </div>

              {/* Right: Tabbed Inspector (Tickets & Knowledge Base) */}
              <div className="lg:col-span-5 p-5 sm:p-6 flex flex-col bg-[#141418] min-h-[420px] lg:min-h-[540px]">
                <div className="flex border-b border-[#27272A] mb-5 font-mono text-xs">
                  <button
                    type="button"
                    onClick={() => setInspectorTab('tickets')}
                    className={`px-4 py-2 uppercase tracking-[0.14em] border-b-2 transition-colors cursor-pointer ${
                      inspectorTab === 'tickets'
                        ? 'border-[#FF4D1C] text-[#F4F3EF]'
                        : 'border-transparent text-[#71717A] hover:text-[#F4F3EF]'
                    }`}
                  >
                    Support Requests
                  </button>
                  <button
                    type="button"
                    onClick={() => setInspectorTab('knowledge')}
                    className={`px-4 py-2 uppercase tracking-[0.14em] border-b-2 transition-colors cursor-pointer ${
                      inspectorTab === 'knowledge'
                        ? 'border-[#FF4D1C] text-[#F4F3EF]'
                        : 'border-transparent text-[#71717A] hover:text-[#F4F3EF]'
                    }`}
                  >
                    Help Articles
                  </button>
                </div>

                {inspectorTab === 'tickets' ? (
                  <TicketsPanel
                    activeConversationId={activeConversationId}
                    tickets={tickets}
                    userRole={user?.role ?? 'customer'}
                    loading={loadingTickets}
                    onTicketCreated={(t) => setTickets((prev) => [t, ...prev])}
                    onTicketUpdated={(updated) =>
                      setTickets((prev) =>
                        prev.map((t) => (t._id === updated._id ? updated : t))
                      )
                    }
                  />
                ) : (
                  <div className="flex flex-col flex-1 gap-3">
                    {inspectedArticle && (
                      <div className="border border-[#00E5FF]/50 bg-[#09090B] p-3.5 space-y-1.5">
                        <div className="flex items-center justify-between font-mono text-[10px] text-[#00E5FF] uppercase">
                          <span>Article Details • {inspectedArticle.category}</span>
                          <button
                            type="button"
                            onClick={() => setInspectedArticle(null)}
                            className="underline text-[#A1A1AA] cursor-pointer"
                          >
                            Close
                          </button>
                        </div>
                        <div className="text-xs font-semibold text-[#F4F3EF]">
                          {inspectedArticle.title}
                        </div>
                        <p className="text-xs text-[#D4D4D8] whitespace-pre-line">
                          {inspectedArticle.content}
                        </p>
                      </div>
                    )}
                    <KnowledgePanel userRole={user?.role ?? 'customer'} />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
