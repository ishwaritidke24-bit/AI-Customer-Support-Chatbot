import { Router } from 'express'
import * as knowledgeController from '../controllers/knowledge.controller.js'
import { authenticate, authorize, optionalAuthenticate } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import {
  articleIdParamSchema,
  articleQuerySchema,
  createArticleSchema,
  updateArticleSchema,
} from '../validators/knowledge.validator.js'

const router = Router()

router.get('/', optionalAuthenticate, validate(articleQuerySchema, 'query'), knowledgeController.list)
router.get('/:id', optionalAuthenticate, validate(articleIdParamSchema, 'params'), knowledgeController.getById)

router.post(
  '/',
  authenticate,
  authorize('agent', 'admin'),
  validate(createArticleSchema),
  knowledgeController.create
)
router.patch(
  '/:id',
  authenticate,
  authorize('agent', 'admin'),
  validate(articleIdParamSchema, 'params'),
  validate(updateArticleSchema),
  knowledgeController.update
)
router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  validate(articleIdParamSchema, 'params'),
  knowledgeController.remove
)

export default router
