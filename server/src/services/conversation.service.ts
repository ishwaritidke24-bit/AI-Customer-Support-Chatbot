import type { AuthUser } from '../middleware/auth.js'
import {
  Conversation,
  type ConversationChannel,
  type ConversationStatus,
  type IConversation,
} from '../models/Conversation.js'
import { Message, type IMessage, type MessageSenderType } from '../models/Message.js'
import { ApiError } from '../utils/ApiError.js'

function assertConversationAccess(conversation: IConversation, actor: AuthUser): void {
  if (actor.role === 'customer' && conversation.userId.toString() !== actor.id) {
    throw new ApiError(403, 'You do not have access to this conversation')
  }
}

export async function createConversation(
  actor: AuthUser,
  input: { title: string; channel: ConversationChannel; initialMessage?: string }
): Promise<{ conversation: IConversation; initialMessage?: IMessage }> {
  const conversation = await Conversation.create({
    userId: actor.id,
    title: input.title,
    channel: input.channel,
    status: 'active',
    lastMessageAt: new Date(),
  })

  if (input.initialMessage) {
    const message = await Message.create({
      conversationId: conversation._id,
      senderId: actor.id,
      senderType: actor.role === 'customer' ? 'customer' : 'agent',
      content: input.initialMessage,
    })
    return { conversation, initialMessage: message }
  }

  return { conversation }
}

export async function listConversations(actor: AuthUser): Promise<IConversation[]> {
  const filter = actor.role === 'customer' ? { userId: actor.id } : {}
  return Conversation.find(filter).sort({ lastMessageAt: -1 })
}

export async function getConversationWithMessages(
  conversationId: string,
  actor: AuthUser
): Promise<{ conversation: IConversation; messages: IMessage[] }> {
  const conversation = await Conversation.findById(conversationId)
  if (!conversation) {
    throw new ApiError(404, 'Conversation not found')
  }
  assertConversationAccess(conversation, actor)

  const messages = await Message.find({ conversationId: conversation._id }).sort({
    createdAt: 1,
  })

  return { conversation, messages }
}

export async function updateConversation(
  conversationId: string,
  actor: AuthUser,
  updates: {
    title?: string
    status?: ConversationStatus
    assignedAgentId?: string | null
  }
): Promise<IConversation> {
  const conversation = await Conversation.findById(conversationId)
  if (!conversation) {
    throw new ApiError(404, 'Conversation not found')
  }
  assertConversationAccess(conversation, actor)

  if (updates.assignedAgentId !== undefined && actor.role === 'customer') {
    throw new ApiError(403, 'Only support staff can assign conversations')
  }

  if (updates.title !== undefined) conversation.title = updates.title
  if (updates.status !== undefined) conversation.status = updates.status
  if (updates.assignedAgentId !== undefined) {
    conversation.assignedAgentId = updates.assignedAgentId as never
  }

  await conversation.save()
  return conversation
}

export async function addMessageToConversation(
  conversationId: string,
  actor: AuthUser,
  input: {
    content: string
    senderType?: MessageSenderType
    citations?: string[]
    metadata?: Record<string, unknown>
  }
): Promise<IMessage> {
  const conversation = await Conversation.findById(conversationId)
  if (!conversation) {
    throw new ApiError(404, 'Conversation not found')
  }
  assertConversationAccess(conversation, actor)

  const senderType: MessageSenderType =
    actor.role === 'customer'
      ? 'customer'
      : input.senderType ?? 'agent'

  const message = await Message.create({
    conversationId: conversation._id,
    senderId: actor.id,
    senderType,
    content: input.content,
    citations: input.citations ?? [],
    metadata: input.metadata ?? {},
  })

  conversation.lastMessageAt = message.createdAt
  await conversation.save()

  return message
}
