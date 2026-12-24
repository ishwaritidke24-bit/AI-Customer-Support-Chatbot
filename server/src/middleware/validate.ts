import type { NextFunction, Request, Response } from 'express'
import type { ZodSchema } from 'zod'

type RequestPart = 'body' | 'query' | 'params'

export function validate(schema: ZodSchema, part: RequestPart = 'body') {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[part])
    if (!result.success) {
      next(result.error)
      return
    }
    if (part === 'query') {
      const target = req.query as Record<string, unknown>
      for (const key of Object.keys(target)) {
        delete target[key]
      }
      Object.assign(target, result.data)
    } else {
      req[part] = result.data
    }
    next()
  }
}
