import type { AuthUser } from '../middleware/auth.js'
import { Conversation } from '../models/Conversation.js'
import {
  getNextTicketNumber,
  Ticket,
  type ITicket,
  type TicketPriority,
  type TicketStatus,
} from '../models/Ticket.js'
import { User } from '../models/User.js'
import { ApiError } from '../utils/ApiError.js'

function assertTicketAccess(ticket: ITicket, actor: AuthUser): void {
  if (actor.role === 'customer' && ticket.requesterId.toString() !== actor.id) {
    throw new ApiError(403, 'You do not have access to this ticket')
  }
}

export async function createTicket(
  actor: AuthUser,
  input: {
    conversationId: string
    subject: string
    description: string
    category: string
    priority: TicketPriority
  }
): Promise<ITicket> {
  const conversation = await Conversation.findById(input.conversationId)
  if (!conversation) {
    throw new ApiError(404, 'Associated conversation not found')
  }

  if (actor.role === 'customer' && conversation.userId.toString() !== actor.id) {
    throw new ApiError(403, 'You cannot create a ticket for another user’s conversation')
  }

  const ticketNumber = await getNextTicketNumber()

  return Ticket.create({
    ticketNumber,
    conversationId: conversation._id,
    requesterId: conversation.userId,
    subject: input.subject,
    description: input.description,
    category: input.category,
    priority: input.priority,
    status: 'open',
  })
}

export async function listTickets(
  actor: AuthUser,
  filters: { status?: TicketStatus; priority?: TicketPriority }
): Promise<ITicket[]> {
  const query: Record<string, unknown> = {}
  if (actor.role === 'customer') {
    query.requesterId = actor.id
  }
  if (filters.status) query.status = filters.status
  if (filters.priority) query.priority = filters.priority

  return Ticket.find(query).sort({ createdAt: -1 })
}

export async function getTicketById(ticketId: string, actor: AuthUser): Promise<ITicket> {
  const ticket = await Ticket.findById(ticketId)
  if (!ticket) {
    throw new ApiError(404, 'Ticket not found')
  }
  assertTicketAccess(ticket, actor)
  return ticket
}

export async function updateTicket(
  ticketId: string,
  actor: AuthUser,
  updates: {
    status?: TicketStatus
    priority?: TicketPriority
    category?: string
    assignedAgentId?: string | null
  }
): Promise<ITicket> {
  const ticket = await Ticket.findById(ticketId)
  if (!ticket) {
    throw new ApiError(404, 'Ticket not found')
  }
  assertTicketAccess(ticket, actor)

  if (actor.role === 'customer') {
    throw new ApiError(403, 'Only support agents or admins can update ticket state')
  }

  if (updates.status !== undefined) ticket.status = updates.status
  if (updates.priority !== undefined) ticket.priority = updates.priority
  if (updates.category !== undefined) ticket.category = updates.category
  if (updates.assignedAgentId !== undefined) {
    ticket.assignedAgentId = updates.assignedAgentId as never
  }

  await ticket.save()
  return ticket
}

export async function assignTicket(
  ticketId: string,
  agentId: string
): Promise<ITicket> {
  const ticket = await Ticket.findById(ticketId)
  if (!ticket) {
    throw new ApiError(404, 'Ticket not found')
  }

  const agent = await User.findById(agentId)
  if (!agent || (agent.role !== 'agent' && agent.role !== 'admin')) {
    throw new ApiError(400, 'Assignee must be a valid agent or admin user')
  }

  ticket.assignedAgentId = agent._id
  if (ticket.status === 'open') {
    ticket.status = 'in-progress'
  }
  await ticket.save()
  return ticket
}
