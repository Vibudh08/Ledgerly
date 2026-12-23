import { randomUUID } from 'node:crypto'
import { Prisma } from '../generated/prisma/client.js'
import { getPrismaClient } from '../config/prisma.js'
import { HttpError } from '../types/http-error.js'
import type { z } from 'zod'
import { createExpenseSchema, updateExpenseSchema } from '../validators/expense.js'
import { calculateTax, decimal, fromDateOnly } from './money.js'
import { toExpenseResponse } from './response-mappers.js'

export type CreateExpenseInput = z.infer<typeof createExpenseSchema>
export type UpdateExpenseInput = z.infer<typeof updateExpenseSchema>

function expenseData(input: CreateExpenseInput | UpdateExpenseInput) {
  const tax = calculateTax(input.amount, input.gstApplicable, input.gstRate)
  return {
    description: input.description,
    category: input.category,
    expenseDate: fromDateOnly(input.expenseDate),
    taxMode: tax.taxMode,
    paymentMode: input.paymentMode,
    baseAmount: decimal(input.amount),
    gstRate: tax.gstRate,
    gstAmount: tax.gstAmount,
    totalAmount: tax.totalAmount,
    billReference: input.billReference ?? null,
    notes: input.notes ?? null,
  }
}

function expenseTransactionData(expense: ReturnType<typeof expenseData>, expenseId: string) {
  return {
    type: 'EXPENSE' as const,
    transactionDate: expense.expenseDate,
    description: expense.description,
    amount: expense.totalAmount,
    paymentMode: expense.paymentMode,
    reference: expense.billReference,
    idempotencyKey: randomUUID(),
    expenseId,
    remarks: expense.notes,
  }
}

export async function listExpenses() {
  const expenses = await getPrismaClient().expense.findMany({
    orderBy: [{ expenseDate: 'desc' }, { createdAt: 'desc' }],
  })
  return expenses.map(toExpenseResponse)
}

export async function getExpense(id: string) {
  const expense = await getPrismaClient().expense.findUnique({ where: { id } })
  if (!expense) throw new HttpError(404, 'EXPENSE_NOT_FOUND', 'Expense was not found.')
  return toExpenseResponse(expense)
}

export async function createExpense(input: CreateExpenseInput) {
  const db = getPrismaClient()
  const data = expenseData(input)
  const expense = await db.$transaction(async (transaction) => {
    const created = await transaction.expense.create({ data })
    await transaction.transaction.create({ data: expenseTransactionData(data, created.id) })
    return created
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
  return toExpenseResponse(expense)
}

export async function updateExpense(id: string, input: UpdateExpenseInput) {
  const db = getPrismaClient()
  const data = expenseData(input)
  const expense = await db.$transaction(async (transaction) => {
    const existing = await transaction.expense.findUnique({ where: { id }, select: { id: true } })
    if (!existing) throw new HttpError(404, 'EXPENSE_NOT_FOUND', 'Expense was not found.')

    const updated = await transaction.expense.update({ where: { id }, data })
    await transaction.transaction.upsert({
      where: { expenseId: id },
      create: expenseTransactionData(data, id),
      update: {
        transactionDate: data.expenseDate,
        description: data.description,
        amount: data.totalAmount,
        paymentMode: data.paymentMode,
        reference: data.billReference,
        remarks: data.notes,
      },
    })
    return updated
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
  return toExpenseResponse(expense)
}

export async function deleteExpense(id: string): Promise<void> {
  const db = getPrismaClient()
  await db.$transaction(async (transaction) => {
    const existing = await transaction.expense.findUnique({ where: { id }, select: { id: true } })
    if (!existing) throw new HttpError(404, 'EXPENSE_NOT_FOUND', 'Expense was not found.')
    await transaction.transaction.deleteMany({ where: { expenseId: id } })
    await transaction.expense.delete({ where: { id } })
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
}
