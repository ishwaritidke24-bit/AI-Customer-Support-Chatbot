import { useState } from 'react'
import { Plus, Ticket } from 'lucide-react'
import {
  ApiClientError,
  ticketsApi,
  type TicketPriority,
  type TicketRecord,
  type TicketStatus,
  type UserRole,
} from '../../lib/api'

interface TicketsPanelProps {
  activeConversationId: string | null
  tickets: TicketRecord[]
  userRole: UserRole
  loading: boolean
  onTicketCreated: (ticket: TicketRecord) => void
  onTicketUpdated: (ticket: TicketRecord) => void
}

const STATUS_OPTIONS: TicketStatus[] = ['open', 'in-progress', 'resolved', 'escalated']

export function TicketsPanel({
  activeConversationId,
  tickets,
  userRole,
  loading,
  onTicketCreated,
  onTicketUpdated,
}: TicketsPanelProps) {
  const [showForm, setShowForm] = useState(false)
  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('general')
  const [priority, setPriority] = useState<TicketPriority>('medium')
  const [submitting, setSubmitting] = useState(false)
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const canUpdateStatus = userRole === 'agent' || userRole === 'admin'

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeConversationId || submitting) return
    setError(null)
    setSubmitting(true)

    try {
      const res = await ticketsApi.create({
        conversationId: activeConversationId,
        subject: subject.trim(),
        description: description.trim(),
        category: category.trim(),
        priority,
      })
      onTicketCreated(res.ticket)
      setSubject('')
      setDescription('')
      setShowForm(false)
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to create ticket')
    } finally {
      setSubmitting(false)
    }
  }

  const handleStatusChange = async (ticketId: string, nextStatus: TicketStatus) => {
    setError(null)
    setUpdatingId(ticketId)
    try {
      const res = await ticketsApi.update(ticketId, { status: nextStatus })
      onTicketUpdated(res.ticket)
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to update ticket')
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="flex items-center justify-between border-b border-[#24242A] pb-3 shrink-0">
        <span className="text-sm uppercase tracking-[0.06em] text-[#D4D4D8] font-semibold">
          Support Requests ({tickets.length})
        </span>
        {activeConversationId && (
          <button
            type="button"
            onClick={() => setShowForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#27272E] bg-[#18181D] px-3 py-1.5 text-[14px] text-[#F4F3EF] hover:border-[#52525B] cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{showForm ? 'Cancel' : 'Raise Request'}</span>
          </button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="mt-3 border border-[#FF4D1C] bg-[#FF4D1C]/10 px-3 py-2 text-sm text-[#FF4D1C]"
        >
          {error}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="mt-4 border border-[#27272A] bg-[#09090B] p-4 space-y-3"
        >
          <input
            type="text"
            required
            minLength={3}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Request subject"
            aria-label="Ticket subject"
            className="w-full bg-[#141418] border border-[#27272A] px-3.5 py-2.5 text-base text-[#F4F3EF] focus:outline-none focus:border-[#FF4D1C]"
          />
          <textarea
            required
            minLength={5}
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe how we can help..."
            aria-label="Ticket description"
            className="w-full bg-[#141418] border border-[#27272A] px-3.5 py-2.5 text-base text-[#F4F3EF] focus:outline-none focus:border-[#FF4D1C]"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              required
              minLength={2}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Category"
              aria-label="Ticket category"
              className="bg-[#141418] border border-[#27272A] px-3 py-2 text-[15px] text-[#F4F3EF] focus:outline-none focus:border-[#FF4D1C]"
            />
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as TicketPriority)}
              aria-label="Ticket priority"
              className="bg-[#141418] border border-[#27272A] px-3 py-2 text-[15px] text-[#F4F3EF] focus:outline-none focus:border-[#FF4D1C]"
            >
              <option value="low">low</option>
              <option value="medium">medium</option>
              <option value="high">high</option>
              <option value="urgent">urgent</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-md bg-[#F4F3EF] py-2.5 text-[15px] font-semibold text-[#09090B] hover:bg-white transition-colors disabled:opacity-50 cursor-pointer"
          >
            {submitting ? 'Submitting...' : 'Submit Request'}
          </button>
        </form>
      )}

      <div
        data-lenis-prevent
        className="mt-4 flex-1 min-h-0 overflow-y-auto space-y-3"
      >
        {loading ? (
          <div className="text-sm text-[#A1A1AA]">Loading support requests...</div>
        ) : tickets.length === 0 ? (
          <div className="rounded-lg border border-[#24242A] bg-[#16161B] p-4 text-sm text-[#A1A1AA] flex items-center gap-2.5">
            <Ticket className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>No support requests yet.</span>
          </div>
        ) : (
          tickets.map((t) => (
            <div key={t._id} className="rounded-lg border border-[#24242A] bg-[#16161B] p-4 space-y-2">
              <div className="flex items-center justify-between gap-2 font-mono text-sm">
                <span className="text-[#E4E4E7] font-semibold">{t.ticketNumber}</span>
                <div className="flex items-center gap-1.5">
                  <span className="rounded uppercase text-[12px] px-2 py-0.5 border border-[#27272E] text-[#A1A1AA]">
                    {t.category}
                  </span>
                  <span className="rounded uppercase text-[12px] px-2 py-0.5 border border-[#27272E] text-[#D4D4D8]">
                    {t.priority}
                  </span>
                </div>
              </div>
              <div className="text-base font-medium text-[#F4F3EF]">{t.subject}</div>
              <div className="flex items-center justify-between gap-2 pt-1 text-[13px]">
                <span className="text-[#A1A1AA]">
                  {t.assignedAgentId ? `Agent: ${t.assignedAgentId.slice(-6)}` : 'Unassigned'}
                </span>
                {canUpdateStatus ? (
                  <select
                    value={t.status}
                    disabled={updatingId === t._id}
                    onChange={(e) =>
                      void handleStatusChange(t._id, e.target.value as TicketStatus)
                    }
                    aria-label={`Status for ticket ${t.ticketNumber}`}
                    className="rounded bg-[#121216] border border-[#27272E] px-2.5 py-1 text-[13px] text-[#F4F3EF] uppercase"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span
                    className={`rounded px-2.5 py-0.5 uppercase font-medium text-[12px] ${
                      t.status === 'escalated'
                        ? 'bg-[#3F3F46] text-[#F4F3EF]'
                        : t.status === 'resolved'
                        ? 'bg-[#064E3B]/60 text-[#6EE7B7]'
                        : 'bg-[#27272E] text-[#D4D4D8]'
                    }`}
                  >
                    {t.status}
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
