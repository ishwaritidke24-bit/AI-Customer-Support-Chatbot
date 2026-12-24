import { Router } from 'express'
import * as ticketController from '../controllers/ticket.controller.js'
import { authenticate, authorize } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import {
  assignTicketSchema,
  createTicketSchema,
  ticketIdParamSchema,
  ticketQuerySchema,
  updateTicketSchema,
} from '../validators/ticket.validator.js'

const router = Router()

router.use(authenticate)

router.get('/', validate(ticketQuerySchema, 'query'), ticketController.list)
router.post('/', validate(createTicketSchema), ticketController.create)
router.get('/:id', validate(ticketIdParamSchema, 'params'), ticketController.getById)
router.patch(
  '/:id',
  authorize('agent', 'admin'),
  validate(ticketIdParamSchema, 'params'),
  validate(updateTicketSchema),
  ticketController.update
)
router.patch(
  '/:id/assign',
  authorize('agent', 'admin'),
  validate(ticketIdParamSchema, 'params'),
  validate(assignTicketSchema),
  ticketController.assign
)

export default router
