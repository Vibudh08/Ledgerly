import type { RequestHandler } from 'express'
import { getValidatedRecordId } from '../middleware/validate-request.js'
import * as expenseService from '../services/expense-service.js'

export const listExpenses: RequestHandler = async (_request, response) => {
  response.json({ data: await expenseService.listExpenses() })
}

export const getExpense: RequestHandler = async (request, response) => {
  response.json({ data: await expenseService.getExpense(getValidatedRecordId(request)) })
}

export const createExpense: RequestHandler = async (request, response) => {
  const expense = await expenseService.createExpense(request.body)
  response.status(201).json({ data: expense })
}

export const updateExpense: RequestHandler = async (request, response) => {
  response.json({ data: await expenseService.updateExpense(getValidatedRecordId(request), request.body) })
}

export const deleteExpense: RequestHandler = async (request, response) => {
  await expenseService.deleteExpense(getValidatedRecordId(request))
  response.status(204).end()
}
