import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  Bot,
  Check,
  Copy,
  FileText,
  History,
  MessageSquarePlus,
  RotateCcw,
  Send,
  ThumbsDown,
  ThumbsUp,
  User,
  UserCheck,
  X,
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
import { ChatHistoryPanel } from '../workbench/ChatHistoryPanel'
import { KnowledgePanel } from '../workbench/KnowledgePanel'
import { TicketsPanel } from '../workbench/TicketsPanel'

const SUGGESTED_QUESTIONS = [
  {
    category: 'Account & Login',
    question: "I can't log in to my account. How can I fix it?",
  },
  {
    category: 'Payments & Billing',
    question: 'I was charged twice. What should I do?',
  },
  {
    category: 'Subscriptions & Plans',
    question: 'How can I upgrade or cancel my subscription?',
  },
  {
    category: 'Product Features',
    question: 'How do I use the features in my plan?',
  },
  {
    category: 'Technical Issues',
    question: 'The application is not working properly. Can you help?',
  },
  {
    category: 'Support Requests',
    question: 'How can I create and track a support ticket?',
  },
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

export function InteractiveDemoSection() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth()
  const reducedMotion = usePrefersReducedMotion()

  const [conversations, setConversations] = useState<ConversationRecord[]>([])
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null)
  const [messages, setMessages] = useState<MessageRecord[]>([])
  const [tickets, setTickets] = useState<TicketRecord[]>([])
  const [activeView, setActiveView] = useState<'chat' | 'tickets' | 'knowledge'>('chat')
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false)

  const [loadingConversations, setLoadingConversations] = useState(false)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [loadingTickets, setLoadingTickets] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [creatingConv, setCreatingConv] = useState(false)
  const [escalating, setEscalating] = useState(false)

  const [inputValue, setInputValue] = useState('')
  const [errorBanner, setErrorBanner] = useState<string | null>(null)
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null)
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null)
  const [feedbackByMessageId, setFeedbackByMessageId] = useState<
    Record<string, 'helpful' | 'not_helpful'>
  >({})
  const [inspectedArticle, setInspectedArticle] = useState<KnowledgeArticleRecord | null>(null)
  const [hasUnreadBelow, setHasUnreadBelow] = useState(false)

  const isSendingRef = useRef(false)
  const creatingConvRef = useRef(false)
  const chatScrollRef = useRef<HTMLDivElement>(null)
  const isNearBottomRef = useRef(true)
  const forceScrollNextRef = useRef(false)

  const scrollToBottom = useCallback(
    (instant = false) => {
      const el = chatScrollRef.current
      if (!el) return
      const behavior = instant || reducedMotion ? 'auto' : 'smooth'
      if (typeof el.scrollTo === 'function') {
        el.scrollTo({ top: el.scrollHeight, behavior })
      } else {
        el.scrollTop = el.scrollHeight
      }
      isNearBottomRef.current = true
      setHasUnreadBelow(false)
    },
    [reducedMotion]
  )

  const handleChatScroll = () => {
    const el = chatScrollRef.current
    if (!el) return
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
    const nearBottom = distanceFromBottom < 80
    isNearBottomRef.current = nearBottom
    if (nearBottom) {
      setHasUnreadBelow(false)
    }
  }

  useEffect(() => {
    const el = chatScrollRef.current
    if (!el) return

    if (messages.length === 0) {
      el.scrollTop = 0
      isNearBottomRef.current = true
      return
    }

    if (forceScrollNextRef.current || isNearBottomRef.current) {
      forceScrollNextRef.current = false
      scrollToBottom()
    } else {
      queueMicrotask(() => setHasUnreadBelow(true))
    }
  }, [messages.length, isSending, scrollToBottom])

  useEffect(() => {
    if (!mobileHistoryOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileHistoryOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [mobileHistoryOpen])

  const loadConversationMessages = useCallback(async (convId: string) => {
    setLoadingMessages(true)
    setErrorBanner(null)
    forceScrollNextRef.current = true
    try {
      const res = await conversationsApi.getById(convId)
      setMessages(res.messages)
    } catch (err) {
      setErrorBanner(
        err instanceof ApiClientError ? err.message : 'Unable to load chat history.'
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
          forceScrollNextRef.current = true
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
            err instanceof ApiClientError ? err.message : 'Unable to load your support chats.'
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
    setMobileHistoryOpen(false)
    setActiveView('chat')
    if (convId === activeConversationId) return
    setActiveConversationId(convId)
    await loadConversationMessages(convId)
  }

  const handleNewChat = async () => {
    if (creatingConvRef.current || isSendingRef.current) return
    creatingConvRef.current = true
    setCreatingConv(true)
    setErrorBanner(null)
    setActiveView('chat')

    try {
      const res = await conversationsApi.create({ title: 'New Chat', channel: 'web' })
      setConversations((prev) => [res.conversation, ...prev])
      setActiveConversationId(res.conversation._id)
      setMessages([])
      setHasUnreadBelow(false)
      setMobileHistoryOpen(false)
    } catch (err) {
      setErrorBanner(
        err instanceof ApiClientError ? err.message : 'Unable to start a new chat.'
      )
    } finally {
      creatingConvRef.current = false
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
      setLastFailedPrompt(null)
      if (isNearBottomRef.current) {
        forceScrollNextRef.current = true
      }

      const res = await conversationsApi.aiReply(targetConversationId, trimmed)
      setMessages((prev) => [...prev, res.userMessage, res.assistantMessage])

      const updatedConv = res.conversation
      setConversations((prev) => {
        const existing = prev.find((c) => c._id === targetConversationId)
        const merged = updatedConv ?? {
          ...(existing ?? {
            _id: targetConversationId,
            userId: user?._id ?? '',
            title: trimmed.slice(0, 60),
            channel: 'web' as const,
            status: 'active' as const,
            createdAt: new Date().toISOString(),
          }),
          title:
            existing?.title === 'New Chat'
              ? trimmed.slice(0, 60)
              : existing?.title ?? trimmed.slice(0, 60),
          lastMessageAt: res.assistantMessage.createdAt,
        }
        return [merged, ...prev.filter((c) => c._id !== targetConversationId)]
      })
    } catch (err) {
      setLastFailedPrompt(trimmed)
      setErrorBanner(
        err instanceof ApiClientError ? err.message : 'Unable to send your message right now.'
      )
    } finally {
      isSendingRef.current = false
      setIsSending(false)
    }
  }

  const handleRenameConversation = async (convId: string, newTitle: string) => {
    setErrorBanner(null)
    try {
      const res = await conversationsApi.update(convId, { title: newTitle })
      setConversations((prev) =>
        prev.map((c) => (c._id === convId ? res.conversation : c))
      )
    } catch (err) {
      setErrorBanner(
        err instanceof ApiClientError ? err.message : 'Unable to rename conversation.'
      )
      throw err
    }
  }

  const handleDeleteConversation = async (convId: string) => {
    setErrorBanner(null)
    try {
      await conversationsApi.remove(convId)
      const remaining = conversations.filter((c) => c._id !== convId)
      setConversations(remaining)

      if (activeConversationId === convId) {
        if (remaining.length > 0) {
          const nextId = remaining[0]._id
          setActiveConversationId(nextId)
          await loadConversationMessages(nextId)
        } else {
          setActiveConversationId(null)
          setMessages([])
        }
      }
    } catch (err) {
      setErrorBanner(
        err instanceof ApiClientError ? err.message : 'Unable to delete conversation.'
      )
      throw err
    }
  }

  const handleCopyMessage = async (msgId: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content)
      setCopiedMessageId(msgId)
      window.setTimeout(() => {
        setCopiedMessageId((prev) => (prev === msgId ? null : prev))
      }, 2000)
    } catch {
      // Clipboard unavailable in some environments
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
        subject: `Support Request: ${activeConv?.title ?? 'Customer Question'}`,
        description:
          messages.length > 0
            ? `Follow-up requested from chat. Last message: "${messages[messages.length - 1].content.slice(0, 240)}"`
            : 'Customer requested additional help from support.',
        category: 'general',
        priority: 'high',
      })

      await conversationsApi.update(activeConversationId, { status: 'escalated' })
      setConversations((prev) =>
        prev.map((c) =>
          c._id === activeConversationId ? { ...c, status: 'escalated' } : c
        )
      )
      setTickets((prev) => [ticketRes.ticket, ...prev])
      setActiveView('tickets')
    } catch (err) {
      setErrorBanner(
        err instanceof ApiClientError ? err.message : 'Unable to create support request.'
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
      setActiveView('knowledge')
    } catch (err) {
      setErrorBanner(
        err instanceof ApiClientError ? err.message : 'Unable to open help article.'
      )
    }
  }

  const activeConversation = conversations.find((c) => c._id === activeConversationId)
  const lastAssistantMessage = [...messages]
    .reverse()
    .find((m) => m.senderType === 'assistant')
  const showEscalationBanner = Boolean(lastAssistantMessage?.metadata?.recommendEscalation)

  return (
    <section
      id="demo"
      className="relative bg-[#F4F3EF] text-[#09090B] bg-grid-light border-t border-[#D4D3CE] pt-20 pb-10 sm:pt-20 sm:pb-12 overflow-x-hidden"
    >
      <div className="mx-auto w-full max-w-[1320px] px-4 sm:px-6 lg:px-8">
        {/* Compact Page Header sized so full workbench fits inside viewport */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <SectionIndex index="06" label="Ask for Help" theme="light" />
            <h2 className="mt-2.5 text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-[-0.025em] leading-[1.1]">
              Chat with our support{' '}
              <span className="font-serif italic font-normal text-[#FF4D1C]">
                assistant.
              </span>
            </h2>
          </div>

          <div className="rounded-lg border border-[#D4D3CE] bg-white px-3.5 py-2 text-sm font-medium text-[#27272A] self-start sm:self-auto max-w-full truncate">
            {isAuthenticated && user
              ? `Signed in as ${user.name}`
              : 'Sign in below to start chatting'}
          </div>
        </div>

        {/* Viewport-fitted 2-Column SaaS Workbench */}
        <div className="mt-4 w-full max-w-full rounded-xl border border-[#24242A] bg-[#0B0B0E] text-[#F4F3EF] shadow-xl overflow-hidden relative">
          {authLoading ? (
            <div className="p-12 text-center text-base text-[#A1A1AA]">
              Loading your account...
            </div>
          ) : !isAuthenticated ? (
            <AuthPanel />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-[250px_minmax(0,1fr)] xl:grid-cols-[268px_minmax(0,1fr)] h-[calc(100dvh-11.5rem)] min-h-[420px] max-h-[600px] w-full max-w-full relative">
              {/* Desktop Recent Chats Sidebar */}
              <aside className="hidden lg:flex flex-col min-h-0 border-r border-[#24242A]">
                <ChatHistoryPanel
                  conversations={conversations}
                  activeConversationId={activeConversationId}
                  loading={loadingConversations}
                  creating={creatingConv}
                  onSelect={(id) => void handleSelectConversation(id)}
                  onNewChat={() => void handleNewChat()}
                  onRename={handleRenameConversation}
                  onDelete={handleDeleteConversation}
                />
              </aside>

              {/* Mobile / Tablet History Drawer */}
              {mobileHistoryOpen && (
                <div
                  id="mobile-chat-history"
                  className="lg:hidden absolute inset-0 z-30 bg-[#0E0E12] flex flex-col min-h-0"
                >
                  <div className="flex items-center justify-between border-b border-[#24242A] px-5 py-3.5 shrink-0">
                    <span className="text-sm font-semibold uppercase tracking-[0.08em] text-[#F4F3EF]">
                      Chat History
                    </span>
                    <button
                      type="button"
                      onClick={() => setMobileHistoryOpen(false)}
                      aria-label="Close recent chats"
                      className="rounded-md border border-[#27272E] p-2 text-[#F4F3EF] hover:border-[#52525B] cursor-pointer"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="flex-1 min-h-0 overflow-hidden">
                    <ChatHistoryPanel
                      conversations={conversations}
                      activeConversationId={activeConversationId}
                      loading={loadingConversations}
                      creating={creatingConv}
                      onSelect={(id) => void handleSelectConversation(id)}
                      onNewChat={() => void handleNewChat()}
                      onRename={handleRenameConversation}
                      onDelete={handleDeleteConversation}
                    />
                  </div>
                </div>
              )}

              {/* Main Workspace Column (Full 1fr width) */}
              <div className="flex flex-col min-w-0 min-h-0 h-full bg-[#0B0B0E] relative">
                {/* Unified Top Bar: History Trigger, Active Title, View Tabs & Get More Help */}
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5 border-b border-[#24242A] px-3.5 sm:px-5 py-2.5 bg-[#0E0E12] shrink-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => setMobileHistoryOpen(true)}
                      aria-controls="mobile-chat-history"
                      aria-expanded={mobileHistoryOpen}
                      className="lg:hidden inline-flex items-center gap-1.5 rounded-md border border-[#27272E] bg-[#16161B] px-3 py-1.5 text-[14px] text-[#F4F3EF] hover:border-[#52525B] cursor-pointer shrink-0"
                    >
                      <History className="h-4 w-4 text-[#A1A1AA]" aria-hidden="true" />
                      <span>Recent Chats</span>
                    </button>

                    <span className="text-[15px] font-medium text-[#F4F3EF] truncate">
                      {activeView === 'chat'
                        ? activeConversation?.title ?? 'New Chat'
                        : activeView === 'tickets'
                        ? 'Support Requests'
                        : 'Help Articles'}
                    </span>
                  </div>

                  {/* Clean Segmented View Switcher + Actions */}
                  <div className="flex flex-wrap items-center justify-between xl:justify-end gap-2 min-w-0 max-w-full">
                    <div
                      role="tablist"
                      aria-label="Workbench views"
                      className="inline-flex flex-wrap max-w-full rounded-lg border border-[#27272E] bg-[#141418] p-0.5 text-[13px] font-medium"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={activeView === 'chat'}
                        onClick={() => setActiveView('chat')}
                        className={`rounded-md px-3 py-1.5 transition-colors cursor-pointer ${
                          activeView === 'chat'
                            ? 'bg-[#23232A] text-[#F4F3EF]'
                            : 'text-[#A1A1AA] hover:text-[#F4F3EF]'
                        }`}
                      >
                        Chat
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={activeView === 'tickets'}
                        onClick={() => setActiveView('tickets')}
                        className={`rounded-md px-3 py-1.5 transition-colors cursor-pointer ${
                          activeView === 'tickets'
                            ? 'bg-[#23232A] text-[#F4F3EF]'
                            : 'text-[#A1A1AA] hover:text-[#F4F3EF]'
                        }`}
                      >
                        Support Requests ({tickets.length})
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={activeView === 'knowledge'}
                        onClick={() => setActiveView('knowledge')}
                        className={`rounded-md px-3 py-1.5 transition-colors cursor-pointer ${
                          activeView === 'knowledge'
                            ? 'bg-[#23232A] text-[#F4F3EF]'
                            : 'text-[#A1A1AA] hover:text-[#F4F3EF]'
                        }`}
                      >
                        Help Articles
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleNewChat()}
                      disabled={creatingConv || isSending}
                      className="lg:hidden inline-flex items-center gap-1.5 rounded-md bg-[#F4F3EF] px-3 py-2 text-[14px] font-medium text-[#09090B] cursor-pointer disabled:opacity-50"
                    >
                      <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
                      <span>New Chat</span>
                    </button>

                    {activeConversationId && activeView === 'chat' && (
                      <button
                        type="button"
                        onClick={() => void handleEscalateConversation()}
                        disabled={escalating || isSending}
                        className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-[#2E2E36] bg-[#16161B] px-3 py-1.5 text-[14px] text-[#E4E4E7] hover:bg-[#222228] hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <UserCheck className="h-4 w-4 text-[#A1A1AA]" aria-hidden="true" />
                        <span>{escalating ? 'Creating...' : 'Get More Help'}</span>
                      </button>
                    )}
                  </div>
                </div>

                {errorBanner && (
                  <div
                    role="alert"
                    className="border-b border-[#7F1D1D] bg-[#450A0A]/50 px-6 py-3 text-sm text-[#FCA5A5] flex flex-wrap items-center justify-between gap-3 shrink-0"
                  >
                    <span>{errorBanner}</span>
                    <div className="flex items-center gap-3 shrink-0">
                      {lastFailedPrompt && (
                        <button
                          type="button"
                          onClick={() => void sendTextMessage(lastFailedPrompt)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#FCA5A5]/40 px-2.5 py-1 text-[13px] text-[#FEE2E2] hover:bg-[#7F1D1D]/60 cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Retry</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setErrorBanner(null)
                          setLastFailedPrompt(null)
                        }}
                        className="underline text-sm cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                )}

                {activeView === 'chat' ? (
                  <>
                    {/* Spacious Chat Messages Area */}
                    <div
                      ref={chatScrollRef}
                      onScroll={handleChatScroll}
                      data-lenis-prevent
                      role="log"
                      aria-live="polite"
                      aria-relevant="additions"
                      aria-busy={isSending || loadingMessages}
                      aria-label="Chat messages"
                      className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-8 py-6 space-y-6 scroll-smooth"
                    >
                      {loadingMessages ? (
                        <div className="text-base text-[#A1A1AA]">
                          Loading chat history...
                        </div>
                      ) : messages.length === 0 ? (
                        <div className="max-w-3xl mx-auto space-y-6 pt-2">
                          <div className="flex gap-4 justify-start">
                            <div
                              className="h-9 w-9 shrink-0 rounded-lg border border-[#27272E] bg-[#16161B] flex items-center justify-center text-[#D4D4D8]"
                              aria-hidden="true"
                            >
                              <Bot className="h-5 w-5" />
                            </div>
                            <div className="rounded-xl border border-[#24242A] bg-[#141418] px-5 py-4 text-base text-[#F4F3EF] leading-relaxed">
                              <div className="mb-1 text-[13px] font-medium text-[#8E8E98]">
                                Kairo Cloud Support
                              </div>
                              <p>
                                Hi! 👋 Welcome to Support. What can I help you with today?
                              </p>
                            </div>
                          </div>

                          <div className="pl-0 sm:pl-13 grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {SUGGESTED_QUESTIONS.map((item) => (
                              <button
                                key={item.question}
                                type="button"
                                disabled={isSending}
                                onClick={() => void sendTextMessage(item.question)}
                                className="text-left rounded-xl border border-[#24242A] bg-[#141418] p-4 hover:border-[#52525B] hover:bg-[#1A1A20] transition-colors cursor-pointer disabled:opacity-50"
                              >
                                <div className="text-[12px] font-medium uppercase tracking-[0.06em] text-[#A1A1AA]">
                                  {item.category}
                                </div>
                                <div className="mt-1.5 text-[15px] text-[#F4F3EF] leading-snug">
                                  {item.question}
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="max-w-3xl mx-auto space-y-6">
                          {messages.map((msg) => {
                            const isUser = msg.senderType === 'customer'
                            const citations: CitationItem[] = msg.metadata?.citations ?? []
                            const evidenceStatus = msg.metadata?.evidenceStatus
                            const sourceLabel = getAnswerSourceLabel(evidenceStatus)
                            const isGreetingOnly =
                              msg.metadata?.retrievalMethod === 'conversational-intent'

                            return (
                              <div
                                key={msg._id}
                                className={`flex gap-3.5 ${isUser ? 'justify-end' : 'justify-start'}`}
                              >
                                {!isUser && (
                                  <div
                                    className="h-9 w-9 shrink-0 rounded-lg border border-[#27272E] bg-[#16161B] flex items-center justify-center text-[#D4D4D8]"
                                    aria-hidden="true"
                                  >
                                    <Bot className="h-5 w-5" />
                                  </div>
                                )}

                                <div
                                  className={`max-w-[88%] sm:max-w-[78%] min-w-0 rounded-xl border px-4 py-3 text-base leading-[1.6] break-words [overflow-wrap:anywhere] ${
                                    isUser
                                      ? 'border-[#3F3F46] bg-[#23232A] text-[#F4F3EF]'
                                      : 'border-[#24242A] bg-[#141418] text-[#E4E4E7]'
                                  }`}
                                >
                                  <div className="mb-1.5 flex items-center justify-between gap-4 text-[13px] text-[#8E8E98]">
                                    <span className="font-medium">
                                      {isUser ? 'You' : 'Kairo AI'}
                                    </span>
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
                                      <span className="rounded-md border border-[#27272E] bg-[#1A1A20] px-2.5 py-1 text-[13px] text-[#A1A1AA]">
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
                                          className="inline-flex items-center gap-1.5 max-w-full text-left rounded-md border border-[#2E2E36] bg-[#18181D] px-3 py-1.5 text-[14px] text-[#D4D4D8] hover:border-[#52525B] hover:text-white transition-colors cursor-pointer break-words [overflow-wrap:anywhere]"
                                        >
                                          <FileText className="h-4 w-4 shrink-0 text-[#A1A1AA]" aria-hidden="true" />
                                          <span>Source: {c.title}</span>
                                        </button>
                                      ))}
                                    </div>
                                  )}

                                  {!isUser && (
                                    <div className="mt-3 pt-2.5 border-t border-[#24242A] flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#8E8E98]">
                                      <button
                                        type="button"
                                        onClick={() => void handleCopyMessage(msg._id, msg.content)}
                                        className="inline-flex items-center gap-1 hover:text-[#F4F3EF] cursor-pointer"
                                      >
                                        {copiedMessageId === msg._id ? (
                                          <>
                                            <Check className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
                                            <span className="text-[#34D399]">Copied</span>
                                          </>
                                        ) : (
                                          <>
                                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                            <span>Copy</span>
                                          </>
                                        )}
                                      </button>

                                      <div className="flex items-center gap-2">
                                        <button
                                          type="button"
                                          aria-pressed={feedbackByMessageId[msg._id] === 'helpful'}
                                          onClick={() =>
                                            setFeedbackByMessageId((prev) => ({
                                              ...prev,
                                              [msg._id]: 'helpful',
                                            }))
                                          }
                                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 border cursor-pointer ${
                                            feedbackByMessageId[msg._id] === 'helpful'
                                              ? 'border-[#52525B] bg-[#22222A] text-[#F4F3EF]'
                                              : 'border-[#27272E] hover:text-[#F4F3EF]'
                                          }`}
                                        >
                                          <ThumbsUp className="h-3 w-3" aria-hidden="true" />
                                          <span>Helpful</span>
                                        </button>
                                        <button
                                          type="button"
                                          aria-pressed={feedbackByMessageId[msg._id] === 'not_helpful'}
                                          onClick={() =>
                                            setFeedbackByMessageId((prev) => ({
                                              ...prev,
                                              [msg._id]: 'not_helpful',
                                            }))
                                          }
                                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 border cursor-pointer ${
                                            feedbackByMessageId[msg._id] === 'not_helpful'
                                              ? 'border-[#52525B] bg-[#22222A] text-[#F4F3EF]'
                                              : 'border-[#27272E] hover:text-[#F4F3EF]'
                                          }`}
                                        >
                                          <ThumbsDown className="h-3 w-3" aria-hidden="true" />
                                          <span>Not Helpful</span>
                                        </button>
                                      </div>
                                    </div>
                                  )}
                                </div>

                                {isUser && (
                                  <div
                                    className="h-9 w-9 shrink-0 rounded-lg border border-[#2E2E36] bg-[#1C1C22] flex items-center justify-center text-[#D4D4D8]"
                                    aria-hidden="true"
                                  >
                                    <User className="h-5 w-5" />
                                  </div>
                                )}
                              </div>
                            )
                          })}

                          {isSending && (
                            <div className="flex items-center gap-2.5 text-[15px] text-[#A1A1AA]">
                              <span
                                className={`h-2 w-2 rounded-full bg-[#A1A1AA] ${
                                  reducedMotion ? '' : 'animate-pulse'
                                }`}
                                aria-hidden="true"
                              />
                              <span>Finding an answer...</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Jump to latest control when reading older messages */}
                    {hasUnreadBelow && messages.length > 0 && (
                      <div className="absolute bottom-24 left-1/2 -translate-x-1/2 z-20">
                        <button
                          type="button"
                          onClick={() => scrollToBottom()}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#3F3F46] bg-[#1C1C22] px-4 py-2 text-[13px] font-medium text-[#F4F3EF] shadow-lg hover:bg-[#27272F] transition-colors cursor-pointer"
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Jump to latest</span>
                        </button>
                      </div>
                    )}

                    {showEscalationBanner && (
                      <div className="border-t border-[#27272E] bg-[#141418] px-5 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-3 text-sm shrink-0">
                        <span className="flex items-center gap-2 text-[#D4D4D8]">
                          <AlertTriangle className="h-4 w-4 shrink-0 text-[#A1A1AA]" aria-hidden="true" />
                          <span>Need extra help? You can raise a support request.</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleEscalateConversation()}
                          disabled={escalating}
                          className="rounded-md border border-[#3F3F46] bg-[#1E1E24] px-3.5 py-1.5 text-[14px] text-[#F4F3EF] hover:bg-[#2A2A32] cursor-pointer whitespace-nowrap"
                        >
                          {escalating ? 'Submitting...' : 'Raise a Support Request'}
                        </button>
                      </div>
                    )}

                    {/* Input Bar anchored at bottom */}
                    <form
                      onSubmit={handleSendMessage}
                      className="border-t border-[#24242A] px-3.5 sm:px-6 py-3 bg-[#0E0E12] shrink-0"
                    >
                      <div className="max-w-3xl mx-auto flex items-center gap-2.5 min-w-0">
                        <input
                          type="text"
                          value={inputValue}
                          onChange={(e) => setInputValue(e.target.value)}
                          placeholder="Ask a support question..."
                          aria-label="Send a customer support message"
                          className="flex-1 min-w-0 rounded-lg bg-[#16161B] border border-[#27272E] px-3.5 py-2.5 text-base text-[#F4F3EF] placeholder:text-[#71717A] focus:outline-none focus:border-[#52525B]"
                        />
                        <button
                          type="submit"
                          disabled={isSending || !inputValue.trim()}
                          className="inline-flex items-center gap-2 rounded-lg bg-[#F4F3EF] px-4 py-2.5 text-[15px] font-semibold text-[#09090B] hover:bg-white transition-colors disabled:opacity-40 cursor-pointer shrink-0"
                        >
                          <span>{isSending ? 'Sending...' : 'Send'}</span>
                          <Send className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </form>
                  </>
                ) : activeView === 'tickets' ? (
                  <div className="flex-1 min-h-0 flex flex-col p-5 sm:p-8 max-w-4xl w-full mx-auto">
                    <div className="mb-4 shrink-0">
                      <button
                        type="button"
                        onClick={() => setActiveView('chat')}
                        className="inline-flex items-center gap-1.5 text-sm text-[#A1A1AA] hover:text-[#F4F3EF] cursor-pointer"
                      >
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        <span>Back to Chat</span>
                      </button>
                    </div>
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
                  </div>
                ) : (
                  <div className="flex-1 min-h-0 flex flex-col p-5 sm:p-8 max-w-4xl w-full mx-auto gap-4">
                    <div className="shrink-0">
                      <button
                        type="button"
                        onClick={() => setActiveView('chat')}
                        className="inline-flex items-center gap-1.5 text-sm text-[#A1A1AA] hover:text-[#F4F3EF] cursor-pointer"
                      >
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        <span>Back to Chat</span>
                      </button>
                    </div>
                    {inspectedArticle && (
                      <div className="rounded-xl border border-[#3F3F46] bg-[#18181D] p-5 space-y-2 shrink-0">
                        <div className="flex items-center justify-between text-[13px] text-[#A1A1AA]">
                          <span>Article Details • {inspectedArticle.category}</span>
                          <button
                            type="button"
                            onClick={() => setInspectedArticle(null)}
                            className="underline text-[#D4D4D8] cursor-pointer"
                          >
                            Close
                          </button>
                        </div>
                        <div className="text-lg font-semibold text-[#F4F3EF]">
                          {inspectedArticle.title}
                        </div>
                        <p className="text-base text-[#D4D4D8] whitespace-pre-line leading-relaxed">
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
