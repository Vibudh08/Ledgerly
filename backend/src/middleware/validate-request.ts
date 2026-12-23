import type { Request, RequestHandler } from 'express'
import type { ZodType } from 'zod'
import { recordIdParamsSchema } from '../validators/common.js'

export function validateBody<T>(schema: ZodType<T>): RequestHandler {
  return (request, _response, next) => {
    const result = schema.safeParse(request.body)
    if (!result.success) {
      next(result.error)
      return
    }
    request.body = result.data
    next()
  }
}

export function validateParams<T>(schema: ZodType<T>): RequestHandler {
  return (request, _response, next) => {
    const result = schema.safeParse(request.params)
    if (!result.success) {
      next(result.error)
      return
    }
    next()
  }
}

export function getValidatedRecordId(request: Request): string {
  return recordIdParamsSchema.parse(request.params).id
}
