import type { Request, Response } from 'express'
import * as authService from '../services/auth.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

export const register = asyncHandler(async (req: Request, res: Response) => {
  const { user, token } = await authService.registerUser(req.body)
  res.status(201).json({
    success: true,
    data: { user, token },
  })
})

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { user, token } = await authService.loginUser(req.body)
  res.status(200).json({
    success: true,
    data: { user, token },
  })
})

export const me = asyncHandler(async (req: Request, res: Response) => {
  const user = await authService.getUserProfile(req.user!.id)
  res.status(200).json({
    success: true,
    data: { user },
  })
})
