import { Router } from 'express'
import * as conversationController from '../controllers/conversation.controller.js'
import { authenticate } from '../middleware/auth.js'
import { aiRateLimiter } from '../middleware/rateLimiter.js'
import { validate } from '../middleware/validate.js'
import {
  aiReplySchema,
  conversationIdParamSchema,
  createConversationSchema,
  createMessageSchema,
  updateConversationSchema,
} from '../validators/conversation.validator.js'

const router = Router()

router.use(authenticate)

router.get('/', conversationController.list)
router.post('/', validate(createConversationSchema), conversationController.create)
router.get(
  '/:id',
  validate(conversationIdParamSchema, 'params'),
  conversationController.getById
)
router.patch(
  '/:id',
  validate(conversationIdParamSchema, 'params'),
  validate(updateConversationSchema),
  conversationController.update
)
router.delete(
  '/:id',
  validate(conversationIdParamSchema, 'params'),
  conversationController.remove
)
router.get(
  '/:id/messages',
  validate(conversationIdParamSchema, 'params'),
  conversationController.listMessages
)
router.post(
  '/:id/messages',
  validate(conversationIdParamSchema, 'params'),
  validate(createMessageSchema),
  conversationController.addMessage
)
router.post(
  '/:id/ai-reply',
  aiRateLimiter,
  validate(conversationIdParamSchema, 'params'),
  validate(aiReplySchema),
  conversationController.aiReply
)

export default router
