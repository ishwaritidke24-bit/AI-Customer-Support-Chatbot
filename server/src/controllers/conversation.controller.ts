import type { Request, Response } from 'express'
import * as conversationService from '../services/conversation.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

export const create = asyncHandler(async (req: Request, res: Response) => {
  const result = await conversationService.createConversation(req.user!, req.body)
  res.status(201).json({
    success: true,
    data: result,
  })
})

export const list = asyncHandler(async (req: Request, res: Response) => {
  const conversations = await conversationService.listConversations(req.user!)
  res.status(200).json({
    success: true,
    data: { conversations },
  })
})

export const getById = asyncHandler(async (req: Request, res: Response) => {
  const result = await conversationService.getConversationWithMessages(
    String(req.params.id),
    req.user!
  )
  res.status(200).json({
    success: true,
    data: result,
  })
})

export const update = asyncHandler(async (req: Request, res: Response) => {
  const conversation = await conversationService.updateConversation(
    String(req.params.id),
    req.user!,
    req.body
  )
  res.status(200).json({
    success: true,
    data: { conversation },
  })
})

export const addMessage = asyncHandler(async (req: Request, res: Response) => {
  const message = await conversationService.addMessageToConversation(
    String(req.params.id),
    req.user!,
    req.body
  )
  res.status(201).json({
    success: true,
    data: { message },
  })
})

export const listMessages = asyncHandler(async (req: Request, res: Response) => {
  const { messages } = await conversationService.getConversationWithMessages(
    String(req.params.id),
    req.user!
  )
  res.status(200).json({
    success: true,
    data: { messages },
  })
})

export const aiReply = asyncHandler(async (req: Request, res: Response) => {
  const result = await conversationService.sendMessageAndGenerateAIReply(
    String(req.params.id),
    req.user!,
    req.body.message
  )
  res.status(201).json({
    success: true,
    data: result,
  })
})

export const remove = asyncHandler(async (req: Request, res: Response) => {
  await conversationService.deleteConversation(String(req.params.id), req.user!)
  res.status(200).json({
    success: true,
    message: 'Conversation deleted',
  })
})
