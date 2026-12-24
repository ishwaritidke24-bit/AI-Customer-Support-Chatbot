import type { Request, Response } from 'express'
import * as ticketService from '../services/ticket.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

export const create = asyncHandler(async (req: Request, res: Response) => {
  const ticket = await ticketService.createTicket(req.user!, req.body)
  res.status(201).json({
    success: true,
    data: { ticket },
  })
})

export const list = asyncHandler(async (req: Request, res: Response) => {
  const tickets = await ticketService.listTickets(req.user!, req.query)
  res.status(200).json({
    success: true,
    data: { tickets },
  })
})

export const getById = asyncHandler(async (req: Request, res: Response) => {
  const ticket = await ticketService.getTicketById(String(req.params.id), req.user!)
  res.status(200).json({
    success: true,
    data: { ticket },
  })
})

export const update = asyncHandler(async (req: Request, res: Response) => {
  const ticket = await ticketService.updateTicket(
    String(req.params.id),
    req.user!,
    req.body
  )
  res.status(200).json({
    success: true,
    data: { ticket },
  })
})

export const assign = asyncHandler(async (req: Request, res: Response) => {
  const ticket = await ticketService.assignTicket(
    String(req.params.id),
    req.body.agentId
  )
  res.status(200).json({
    success: true,
    data: { ticket },
  })
})
