import type { AuthUser } from '../middleware/auth.js'
import {
  Conversation,
  type ConversationChannel,
  type ConversationStatus,
  type IConversation,
} from '../models/Conversation.js'
import { Message, type IMessage, type MessageSenderType } from '../models/Message.js'
import { ApiError } from '../utils/ApiError.js'
import {
  generateGroundedSupportReply,
  type GeminiGenerator,
  type GroundedAIResponse,
} from './ai.service.js'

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

export async function sendMessageAndGenerateAIReply(
  conversationId: string,
  actor: AuthUser,
  messageContent: string,
  geminiClientOverride?: GeminiGenerator | null
): Promise<{
  conversation: IConversation
  userMessage: IMessage
  assistantMessage: IMessage
  aiResponse: GroundedAIResponse
}> {
  const conversation = await Conversation.findById(conversationId)
  if (!conversation) {
    throw new ApiError(404, 'Conversation not found')
  }
  assertConversationAccess(conversation, actor)

  const recentMessages = await Message.find({ conversationId: conversation._id })
    .sort({ createdAt: -1 })
    .limit(6)

  if (recentMessages.length === 0 && conversation.title === 'New Chat') {
    const cleanTitle = messageContent.trim().replace(/\s+/g, ' ').slice(0, 60)
    if (cleanTitle) {
      conversation.title = cleanTitle
    }
  }

  const userMessage = await Message.create({
    conversationId: conversation._id,
    senderId: actor.id,
    senderType: actor.role === 'customer' ? 'customer' : 'agent',
    content: messageContent,
  })

  const aiResponse = await generateGroundedSupportReply({
    customerMessage: messageContent,
    conversationHistory: recentMessages
      .reverse()
      .map((m) => ({ senderType: m.senderType, content: m.content })),
    geminiClientOverride,
  })

  const assistantMessage = await Message.create({
    conversationId: conversation._id,
    senderType: 'assistant',
    content: aiResponse.answer,
    citations: aiResponse.citations.map((c) => c.articleId),
    metadata: {
      citations: aiResponse.citations,
      evidenceStatus: aiResponse.evidenceStatus,
      recommendEscalation: aiResponse.recommendEscalation,
      retrievalMethod: aiResponse.retrievalMethod,
    },
  })

  conversation.lastMessageAt = assistantMessage.createdAt
  await conversation.save()

  return { conversation, userMessage, assistantMessage, aiResponse }
}

export async function deleteConversation(
  conversationId: string,
  actor: AuthUser
): Promise<void> {
  const conversation = await Conversation.findById(conversationId)
  if (!conversation) {
    throw new ApiError(404, 'Conversation not found')
  }
  assertConversationAccess(conversation, actor)

  await Message.deleteMany({ conversationId: conversation._id })
  await Conversation.deleteOne({ _id: conversation._id })
}
