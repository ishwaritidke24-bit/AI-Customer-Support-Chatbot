import { useState } from 'react'
import { Check, MessageSquarePlus, MoreVertical, Pencil, Search, Trash2, X } from 'lucide-react'
import type { ConversationRecord } from '../../lib/api'

interface ChatHistoryPanelProps {
  conversations: ConversationRecord[]
  activeConversationId: string | null
  loading: boolean
  creating: boolean
  onSelect: (conversationId: string) => void
  onNewChat: () => void
  onRename: (conversationId: string, newTitle: string) => Promise<void>
  onDelete: (conversationId: string) => Promise<void>
}

function formatRelativeDate(isoString: string): string {
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return ''

  const now = new Date()
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const targetStart = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const diffDays = Math.round(
    (todayStart.getTime() - targetStart.getTime()) / (1000 * 60 * 60 * 24)
  )

  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return 'Yesterday'
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' })
}

export function ChatHistoryPanel({
  conversations,
  activeConversationId,
  loading,
  creating,
  onSelect,
  onNewChat,
  onRename,
  onDelete,
}: ChatHistoryPanelProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null)
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const filteredConversations = searchQuery.trim()
    ? conversations.filter((c) =>
        c.title.toLowerCase().includes(searchQuery.trim().toLowerCase())
      )
    : conversations

  const startRename = (conv: ConversationRecord) => {
    setMenuOpenId(null)
    setConfirmDeleteId(null)
    setRenamingId(conv._id)
    setRenameValue(conv.title)
  }

  const submitRename = async (convId: string) => {
    const trimmed = renameValue.trim()
    if (!trimmed || busyId) return
    setBusyId(convId)
    try {
      await onRename(convId, trimmed)
      setRenamingId(null)
    } finally {
      setBusyId(null)
    }
  }

  const confirmDelete = async (convId: string) => {
    if (busyId) return
    setBusyId(convId)
    try {
      await onDelete(convId)
      setConfirmDeleteId(null)
      setMenuOpenId(null)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="flex flex-col h-full min-h-0 bg-[#0E0E12]">
      <div className="p-4 border-b border-[#24242A] space-y-3 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm uppercase tracking-[0.1em] text-[#A1A1AA] font-semibold">
            Recent Chats
          </h3>
          <button
            type="button"
            onClick={onNewChat}
            disabled={creating}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#F4F3EF] px-3 py-1.5 text-[14px] font-medium text-[#09090B] hover:bg-white transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
            <span>{creating ? 'Opening...' : 'New Chat'}</span>
          </button>
        </div>

        <div className="relative">
          <Search
            className="h-4 w-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search chats..."
            aria-label="Search recent chats"
            className="w-full rounded-md bg-[#16161B] border border-[#27272E] pl-9 pr-3 py-2 text-sm text-[#F4F3EF] placeholder:text-[#71717A] focus:outline-none focus:border-[#52525B]"
          />
        </div>
      </div>

      <div
        data-lenis-prevent
        className="flex-1 min-h-0 overflow-y-auto p-3 space-y-1.5"
        aria-label="Recent chats list"
      >
        {loading ? (
          <div className="p-3 text-sm text-[#A1A1AA]">Loading chats...</div>
        ) : filteredConversations.length === 0 ? (
          <div className="rounded-lg border border-[#24242A] bg-[#141418] p-4 text-sm text-[#A1A1AA]">
            {conversations.length === 0 ? (
              <>
                No previous chats yet. Click <strong>New Chat</strong> to start.
              </>
            ) : (
              'No chats match your search.'
            )}
          </div>
        ) : (
          filteredConversations.map((conv) => {
            const isActive = conv._id === activeConversationId
            const isMenuOpen = menuOpenId === conv._id
            const isRenaming = renamingId === conv._id
            const isConfirmingDelete = confirmDeleteId === conv._id
            const isBusy = busyId === conv._id

            return (
              <div
                key={conv._id}
                className={`relative rounded-lg border transition-colors ${
                  isActive
                    ? 'border-[#3F3F46] bg-[#1A1A20] text-[#F4F3EF]'
                    : 'border-transparent bg-transparent text-[#D4D4D8] hover:bg-[#16161B] hover:text-[#F4F3EF]'
                }`}
              >
                {isRenaming ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      void submitRename(conv._id)
                    }}
                    className="p-3 space-y-2"
                  >
                    <input
                      type="text"
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') setRenamingId(null)
                      }}
                      aria-label="Rename conversation title"
                      autoFocus
                      className="w-full rounded-md bg-[#0E0E12] border border-[#52525B] px-2.5 py-1.5 text-[15px] text-[#F4F3EF] focus:outline-none focus:border-[#A1A1AA]"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setRenamingId(null)}
                        className="rounded-md border border-[#27272E] px-2.5 py-1 text-[13px] text-[#A1A1AA] hover:text-[#F4F3EF] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isBusy || !renameValue.trim()}
                        className="inline-flex items-center gap-1 rounded-md bg-[#F4F3EF] px-2.5 py-1 text-[13px] font-medium text-[#09090B] cursor-pointer disabled:opacity-50"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Save</span>
                      </button>
                    </div>
                  </form>
                ) : isConfirmingDelete ? (
                  <div className="p-3 space-y-2.5 rounded-lg bg-[#18181D] border border-[#3F3F46]">
                    <p className="text-[14px] text-[#F4F3EF] leading-snug">
                      Delete this conversation? This cannot be undone.
                    </p>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteId(null)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#27272E] px-2.5 py-1 text-[13px] text-[#D4D4D8] hover:text-[#F4F3EF] cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Cancel</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void confirmDelete(conv._id)}
                        className="inline-flex items-center gap-1 rounded-md bg-[#DC2626] px-2.5 py-1 text-[13px] font-medium text-white hover:bg-[#B91C1C] cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isBusy ? 'Deleting...' : 'Delete'}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-1 p-3">
                    <button
                      type="button"
                      aria-current={isActive ? 'true' : undefined}
                      onClick={() => {
                        setMenuOpenId(null)
                        onSelect(conv._id)
                      }}
                      className="flex-1 text-left min-w-0 cursor-pointer"
                    >
                      <div className="text-[15px] font-medium leading-snug line-clamp-2 break-words [overflow-wrap:anywhere]">
                        {conv.title}
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[13px] text-[#8E8E98]">
                        <span>{formatRelativeDate(conv.lastMessageAt || conv.createdAt)}</span>
                        {isActive && (
                          <span className="text-[12px] text-[#D4D4D8] font-medium">
                            Active
                          </span>
                        )}
                      </div>
                    </button>

                    <button
                      type="button"
                      aria-label={`Actions for ${conv.title}`}
                      aria-expanded={isMenuOpen}
                      onClick={() => setMenuOpenId(isMenuOpen ? null : conv._id)}
                      className="p-1.5 rounded-md text-[#8E8E98] hover:text-[#F4F3EF] hover:bg-[#24242A] shrink-0 cursor-pointer"
                    >
                      <MoreVertical className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                )}

                {isMenuOpen && !isRenaming && !isConfirmingDelete && (
                  <div
                    role="menu"
                    className="border-t border-[#27272E] bg-[#121216] rounded-b-lg px-2 py-1.5 flex items-center justify-end gap-2"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => startRename(conv)}
                      className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[13px] text-[#D4D4D8] hover:text-[#F4F3EF] hover:bg-[#222228] cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Rename</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpenId(null)
                        setConfirmDeleteId(conv._id)
                      }}
                      className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[13px] text-[#F87171] hover:bg-[#DC2626]/15 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
