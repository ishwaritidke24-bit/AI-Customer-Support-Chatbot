import { MessageSquarePlus } from 'lucide-react'
import type { ConversationRecord } from '../../lib/api'

interface ChatHistoryPanelProps {
  conversations: ConversationRecord[]
  activeConversationId: string | null
  loading: boolean
  creating: boolean
  onSelect: (conversationId: string) => void
  onNewChat: () => void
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
}: ChatHistoryPanelProps) {
  return (
    <div className="flex flex-col h-full bg-[#09090B]">
      <div className="p-4 border-b border-[#27272A] flex items-center justify-between gap-2">
        <h3 className="font-mono text-sm uppercase tracking-[0.12em] text-[#F4F3EF] font-semibold">
          Recent Chats
        </h3>
        <button
          type="button"
          onClick={onNewChat}
          disabled={creating}
          className="inline-flex items-center gap-1.5 bg-[#FF4D1C] px-3 py-2 text-[14px] font-semibold text-[#09090B] hover:bg-[#F4F3EF] transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
        >
          <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
          <span>{creating ? 'Opening...' : 'New Chat'}</span>
        </button>
      </div>

      <div
        className="flex-1 overflow-y-auto p-3 space-y-2 max-h-[480px] lg:max-h-[540px]"
        aria-label="Recent chats list"
      >
        {loading ? (
          <div className="p-3 text-sm text-[#A1A1AA]">Loading chats...</div>
        ) : conversations.length === 0 ? (
          <div className="border border-[#27272A] bg-[#141418] p-4 text-sm text-[#A1A1AA]">
            No previous chats yet. Click <strong>New Chat</strong> to start.
          </div>
        ) : (
          conversations.map((conv) => {
            const isActive = conv._id === activeConversationId
            return (
              <button
                key={conv._id}
                type="button"
                aria-current={isActive ? 'true' : undefined}
                onClick={() => onSelect(conv._id)}
                className={`w-full text-left p-3.5 border transition-colors cursor-pointer ${
                  isActive
                    ? 'border-[#FF4D1C] border-l-4 bg-[#141418] text-[#F4F3EF]'
                    : 'border-[#27272A] bg-[#09090B] text-[#D4D4D8] hover:bg-[#141418]/70 hover:text-[#F4F3EF]'
                }`}
              >
                <div className="text-[15px] font-medium leading-snug line-clamp-2">
                  {conv.title}
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[13px] text-[#A1A1AA]">
                  <span>{formatRelativeDate(conv.lastMessageAt || conv.createdAt)}</span>
                  {isActive && (
                    <span className="font-mono text-[12px] text-[#FF4D1C] uppercase">
                      Active
                    </span>
                  )}
                </div>
              </button>
            )
          })
        )}
      </div>
    </div>
  )
}
