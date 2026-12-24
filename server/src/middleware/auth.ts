import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { User, type UserRole } from '../models/User.js'
import { ApiError } from '../utils/ApiError.js'

export interface AuthUser {
  id: string
  name: string
  email: string
  role: UserRole
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser
    }
  }
}

interface JwtPayload {
  sub: string
  role: UserRole
}

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    next(new ApiError(401, 'Authentication required'))
    return
  }

  const token = header.slice(7).trim()
  if (!token) {
    next(new ApiError(401, 'Authentication required'))
    return
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload
    const user = await User.findById(decoded.sub).select('name email role')
    if (!user) {
      next(new ApiError(401, 'Invalid authentication token'))
      return
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    }
    next()
  } catch {
    next(new ApiError(401, 'Invalid or expired authentication token'))
  }
}

export async function optionalAuthenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    next()
    return
  }

  const token = header.slice(7).trim()
  if (!token) {
    next()
    return
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload
    const user = await User.findById(decoded.sub).select('name email role')
    if (user) {
      req.user = {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
      }
    }
  } catch {
    // Ignore invalid optional token and proceed as unauthenticated
  }
  next()
}

export function authorize(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new ApiError(401, 'Authentication required'))
      return
    }
    if (!allowedRoles.includes(req.user.role)) {
      next(new ApiError(403, 'Insufficient permissions for this action'))
      return
    }
    next()
  }
}
