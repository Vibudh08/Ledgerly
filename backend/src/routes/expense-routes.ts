import { Router } from 'express'
import * as controller from '../controllers/expense-controller.js'
import { validateBody, validateParams } from '../middleware/validate-request.js'
import { recordIdParamsSchema } from '../validators/common.js'
import { createExpenseSchema, updateExpenseSchema } from '../validators/expense.js'

export const expenseRoutes = Router()
expenseRoutes.get('/expenses', controller.listExpenses)
expenseRoutes.get('/expenses/:id', validateParams(recordIdParamsSchema), controller.getExpense)
expenseRoutes.post('/expenses', validateBody(createExpenseSchema), controller.createExpense)
expenseRoutes.put('/expenses/:id', validateParams(recordIdParamsSchema), validateBody(updateExpenseSchema), controller.updateExpense)
expenseRoutes.delete('/expenses/:id', validateParams(recordIdParamsSchema), controller.deleteExpense)
