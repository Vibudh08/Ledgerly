import type { RequestHandler } from 'express'
import { getValidatedRecordId } from '../middleware/validate-request.js'
import { idempotencyKeySchema } from '../validators/transaction.js'
import * as transactionService from '../services/transaction-service.js'

export const listTransactions: RequestHandler = async (_request, response) => {
  response.json({ data: await transactionService.listTransactions() })
}

export const getTransaction: RequestHandler = async (request, response) => {
  response.json({ data: await transactionService.getTransaction(getValidatedRecordId(request)) })
}

export const createTransaction: RequestHandler = async (request, response) => {
  const idempotencyKey = idempotencyKeySchema.parse(request.header('Idempotency-Key'))
  const result = await transactionService.createTransaction(request.body, idempotencyKey)
  response.status(result.created ? 201 : 200).json({ data: result.transaction })
}

export const updateTransaction: RequestHandler = async (request, response) => {
  response.json({ data: await transactionService.updateTransaction(getValidatedRecordId(request), request.body) })
}

export const deleteTransaction: RequestHandler = async (request, response) => {
  await transactionService.deleteTransaction(getValidatedRecordId(request))
  response.status(204).end()
}
