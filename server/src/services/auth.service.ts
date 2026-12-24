import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { User, type IUser, type UserRole } from '../models/User.js'
import { ApiError } from '../utils/ApiError.js'

const SALT_ROUNDS = 10

function signToken(userId: string, role: UserRole): string {
  return jwt.sign({ sub: userId, role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  })
}

export async function registerUser(input: {
  name: string
  email: string
  password: string
}): Promise<{ user: IUser; token: string }> {
  const existing = await User.findOne({ email: input.email })
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists')
  }

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS)

  // Public registration always creates a customer account to prevent privilege escalation
  const user = await User.create({
    name: input.name,
    email: input.email,
    passwordHash,
    role: 'customer',
  })

  const token = signToken(user._id.toString(), user.role)
  return { user, token }
}

export async function loginUser(input: {
  email: string
  password: string
}): Promise<{ user: IUser; token: string }> {
  const user = await User.findOne({ email: input.email }).select('+passwordHash')
  if (!user) {
    throw new ApiError(401, 'Invalid email or password')
  }

  const valid = await bcrypt.compare(input.password, user.passwordHash)
  if (!valid) {
    throw new ApiError(401, 'Invalid email or password')
  }

  const token = signToken(user._id.toString(), user.role)
  return { user, token }
}

export async function getUserProfile(userId: string): Promise<IUser> {
  const user = await User.findById(userId)
  if (!user) {
    throw new ApiError(404, 'User not found')
  }
  return user
}
