import type { ErrorRequestHandler } from 'express'
import { Prisma } from '../generated/prisma/client.js'
import { ZodError } from 'zod'
import { HttpError } from '../types/http-error.js'
import type { ApiErrorResponse } from '../types/api-error.js'

export const errorHandler: ErrorRequestHandler = (error: unknown, request, response, next) => {
  if (response.headersSent) {
    next(error)
    return
  }

  if (error instanceof HttpError) {
    const body: ApiErrorResponse = {
      error: {
        code: error.code,
        message: error.message,
        ...(error.details === undefined ? {} : { details: error.details }),
      },
    }
    response.status(error.statusCode).json(body)
    return
  }

  if (error instanceof ZodError) {
    const body: ApiErrorResponse = {
      error: {
        code: 'VALIDATION_ERROR',
        message: 'The request did not pass validation.',
        details: error.issues.map((issue) => ({ path: issue.path, message: issue.message })),
      },
    }
    response.status(400).json(body)
    return
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      response.status(409).json({ error: { code: 'DUPLICATE_VALUE', message: 'A record with the same unique value already exists.', details: error.meta?.target } })
      return
    }
    if (error.code === 'P2003') {
      response.status(409).json({ error: { code: 'REFERENCE_CONFLICT', message: 'A related record prevents this change.' } })
      return
    }
    if (error.code === 'P2025') {
      response.status(404).json({ error: { code: 'RECORD_NOT_FOUND', message: 'The requested record was not found.' } })
      return
    }
    if (error.code === 'P2000' || error.code === 'P2004') {
      response.status(400).json({ error: { code: 'CONSTRAINT_VIOLATION', message: 'The request violates a database field or integrity constraint.' } })
      return
    }
    if (error.code === 'P2034') {
      response.status(409).json({ error: { code: 'CONCURRENT_UPDATE', message: 'Another request changed the same financial record. Retry the request.' } })
      return
    }
    if (error.code === 'P2024') {
      response.status(503).json({ error: { code: 'DATABASE_POOL_TIMEOUT', message: 'The database connection is taking longer than expected. Check the record list before retrying.' } })
      return
    }
    if (error.code === 'P2028') {
      response.status(503).json({ error: { code: 'DATABASE_TRANSACTION_TIMEOUT', message: 'The database transaction took too long. Check the record list before retrying.' } })
      return
    }
  }

  if (error instanceof Error && error.name === 'PrismaClientInitializationError') {
    console.error(`[api] ${request.method} ${request.path} database initialization failed`)
    response.status(503).json({ error: { code: 'DATABASE_UNAVAILABLE', message: 'The database is temporarily unavailable. Check the record list before retrying.' } })
    return
  }

  if (error instanceof SyntaxError && 'status' in error && error.status === 400) {
    response.status(400).json({ error: { code: 'INVALID_JSON', message: 'The request body contains invalid JSON.' } })
    return
  }

  const body: ApiErrorResponse = {
    error: { code: 'INTERNAL_SERVER_ERROR', message: 'An unexpected server error occurred.' },
  }
  const diagnostic = error instanceof Prisma.PrismaClientKnownRequestError
    ? error.code
    : error instanceof Error
      ? error.name
      : 'UnknownError'
  console.error(`[api] ${request.method} ${request.path} failed (${diagnostic})`)
  response.status(500).json(body)
}
