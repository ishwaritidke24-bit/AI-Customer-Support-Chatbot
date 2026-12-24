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
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between border-b border-[#27272A] pb-3 font-mono text-xs">
        <span className="uppercase tracking-[0.14em] text-[#FF4D1C]">
          Support Requests ({tickets.length})
        </span>
        {activeConversationId && (
          <button
            type="button"
            onClick={() => setShowForm((prev) => !prev)}
            className="inline-flex items-center gap-1 border border-[#27272A] px-2.5 py-1 text-[11px] uppercase text-[#F4F3EF] hover:border-[#FF4D1C] cursor-pointer"
          >
            <Plus className="h-3 w-3" aria-hidden="true" />
            <span>{showForm ? 'Cancel' : 'Raise Request'}</span>
          </button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="mt-3 border border-[#FF4D1C] bg-[#FF4D1C]/10 px-3 py-2 font-mono text-[11px] text-[#FF4D1C]"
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
            placeholder="Ticket subject"
            aria-label="Ticket subject"
            className="w-full bg-[#141418] border border-[#27272A] px-3 py-2 text-xs text-[#F4F3EF] focus:outline-none focus:border-[#FF4D1C]"
          />
          <textarea
            required
            minLength={5}
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the issue..."
            aria-label="Ticket description"
            className="w-full bg-[#141418] border border-[#27272A] px-3 py-2 text-xs text-[#F4F3EF] focus:outline-none focus:border-[#FF4D1C]"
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
              className="bg-[#141418] border border-[#27272A] px-3 py-1.5 text-xs text-[#F4F3EF] focus:outline-none focus:border-[#FF4D1C]"
            />
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as TicketPriority)}
              aria-label="Ticket priority"
              className="bg-[#141418] border border-[#27272A] px-2 py-1.5 font-mono text-xs text-[#F4F3EF] focus:outline-none focus:border-[#FF4D1C]"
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
            className="w-full bg-[#FF4D1C] py-2 font-mono text-xs uppercase tracking-[0.14em] text-[#09090B] font-semibold hover:bg-[#F4F3EF] transition-colors disabled:opacity-50 cursor-pointer"
          >
            {submitting ? 'Submitting...' : 'Submit Request'}
          </button>
        </form>
      )}

      <div className="mt-4 flex-1 overflow-y-auto space-y-3 max-h-[340px]">
        {loading ? (
          <div className="font-mono text-xs text-[#A1A1AA]">Loading support requests...</div>
        ) : tickets.length === 0 ? (
          <div className="border border-[#27272A] bg-[#09090B] p-4 font-mono text-xs text-[#71717A] flex items-center gap-2">
            <Ticket className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>No support requests yet.</span>
          </div>
        ) : (
          tickets.map((t) => (
            <div key={t._id} className="border border-[#27272A] bg-[#09090B] p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2 font-mono text-xs">
                <span className="text-[#00E5FF] font-semibold">{t.ticketNumber}</span>
                <div className="flex items-center gap-1.5">
                  <span className="uppercase text-[10px] px-1.5 py-0.5 border border-[#27272A] text-[#71717A]">
                    {t.category}
                  </span>
                  <span className="uppercase text-[10px] px-2 py-0.5 border border-[#27272A] text-[#A1A1AA]">
                    {t.priority}
                  </span>
                </div>
              </div>
              <div className="text-sm font-medium text-[#F4F3EF]">{t.subject}</div>
              <div className="flex items-center justify-between gap-2 pt-1 font-mono text-[11px]">
                <span className="text-[#71717A]">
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
                    className="bg-[#141418] border border-[#27272A] px-2 py-0.5 text-[#F4F3EF] uppercase"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span
                    className={`px-2 py-0.5 uppercase font-semibold ${
                      t.status === 'escalated'
                        ? 'bg-[#FF4D1C] text-[#09090B]'
                        : t.status === 'resolved'
                        ? 'bg-[#00E5FF]/20 text-[#00E5FF]'
                        : 'bg-[#27272A] text-[#F4F3EF]'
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
