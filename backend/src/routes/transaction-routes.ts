import { Router } from 'express'
import * as controller from '../controllers/transaction-controller.js'
import { validateBody, validateParams } from '../middleware/validate-request.js'
import { recordIdParamsSchema } from '../validators/common.js'
import { createTransactionSchema, updateTransactionSchema } from '../validators/transaction.js'

export const transactionRoutes = Router()
transactionRoutes.get('/transactions', controller.listTransactions)
transactionRoutes.get('/transactions/:id', validateParams(recordIdParamsSchema), controller.getTransaction)
transactionRoutes.post('/transactions', validateBody(createTransactionSchema), controller.createTransaction)
transactionRoutes.put('/transactions/:id', validateParams(recordIdParamsSchema), validateBody(updateTransactionSchema), controller.updateTransaction)
transactionRoutes.delete('/transactions/:id', validateParams(recordIdParamsSchema), controller.deleteTransaction)
