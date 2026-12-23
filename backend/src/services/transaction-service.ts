import { Prisma } from '../generated/prisma/client.js'
import { getPrismaClient } from '../config/prisma.js'
import { HttpError } from '../types/http-error.js'
import type { z } from 'zod'
import { createTransactionSchema, updateTransactionSchema } from '../validators/transaction.js'
import { decimal, fromDateOnly, getPaymentStatus, toDateOnly } from './money.js'
import { toTransactionResponse } from './response-mappers.js'

export type CreateTransactionInput = z.infer<typeof createTransactionSchema>
export type UpdateTransactionInput = z.infer<typeof updateTransactionSchema>

function asDate(value: string | undefined): Date {
  return value ? new Date(value) : new Date()
}

function safeExpenseMode(value: string): value is 'CASH' | 'UPI' | 'BANK_TRANSFER' | 'CARD' {
  return value === 'CASH' || value === 'UPI' || value === 'BANK_TRANSFER' || value === 'CARD'
}

function isSameIdempotentRequest(
  existing: {
    type: string
    transactionDate: Date
    description: string
    amount: Prisma.Decimal
    paymentMode: string
    reference: string | null
    purchaseId: string | null
    expenseId: string | null
    remarks: string | null
  },
  input: CreateTransactionInput,
): boolean {
  if (
    existing.type !== input.type ||
    !existing.amount.equals(input.amount) ||
    existing.description !== input.description ||
    existing.paymentMode !== input.paymentMode ||
    existing.reference !== (input.reference ?? null) ||
    existing.remarks !== (input.remarks ?? null)
  ) return false

  if (input.transactionDate && existing.transactionDate.toISOString() !== new Date(input.transactionDate).toISOString()) return false
  if (input.type === 'INCOME') return existing.purchaseId === null && existing.expenseId === null
  if (input.type === 'EXPENSE') return existing.expenseId === input.expenseId && existing.purchaseId === null
  return existing.purchaseId === input.purchaseId && existing.expenseId === null
}

async function amountPaidFor(transaction: Prisma.TransactionClient, purchaseId: string, excludingId?: string) {
  const result = await transaction.transaction.aggregate({
    where: {
      purchaseId,
      type: 'PURCHASE_PAYMENT',
      ...(excludingId ? { id: { not: excludingId } } : {}),
    },
    _sum: { amount: true },
  })
  return result._sum.amount ?? new Prisma.Decimal(0)
}

async function syncPurchaseStatus(transaction: Prisma.TransactionClient, purchaseId: string) {
  const purchase = await transaction.purchase.findUnique({ where: { id: purchaseId }, select: { totalAmount: true } })
  if (!purchase) throw new HttpError(404, 'PURCHASE_NOT_FOUND', 'Purchase was not found.')
  const amountPaid = await amountPaidFor(transaction, purchaseId)
  await transaction.purchase.update({
    where: { id: purchaseId },
    data: { paymentStatus: getPaymentStatus(purchase.totalAmount, amountPaid) },
  })
}

export async function listTransactions() {
  const transactions = await getPrismaClient().transaction.findMany({
    orderBy: [{ transactionDate: 'desc' }, { createdAt: 'desc' }],
  })
  return transactions.map(toTransactionResponse)
}

export async function getTransaction(id: string) {
  const transaction = await getPrismaClient().transaction.findUnique({ where: { id } })
  if (!transaction) throw new HttpError(404, 'TRANSACTION_NOT_FOUND', 'Transaction was not found.')
  return toTransactionResponse(transaction)
}

export async function createTransaction(input: CreateTransactionInput, idempotencyKey: string) {
  const db = getPrismaClient()
  const existing = await db.transaction.findUnique({ where: { idempotencyKey } })
  if (existing) {
    if (!isSameIdempotentRequest(existing, input)) {
      throw new HttpError(409, 'IDEMPOTENCY_KEY_REUSED', 'This Idempotency-Key was already used for a different transaction.')
    }
    return { transaction: toTransactionResponse(existing), created: false }
  }

  const created = await db.$transaction(async (transaction) => {
    const repeatedRequest = await transaction.transaction.findUnique({ where: { idempotencyKey } })
    if (repeatedRequest) {
      if (!isSameIdempotentRequest(repeatedRequest, input)) {
        throw new HttpError(409, 'IDEMPOTENCY_KEY_REUSED', 'This Idempotency-Key was already used for a different transaction.')
      }
      return repeatedRequest
    }

    if (input.type === 'INCOME') {
      return transaction.transaction.create({
        data: {
          type: 'INCOME',
          transactionDate: asDate(input.transactionDate),
          description: input.description,
          amount: decimal(input.amount),
          paymentMode: input.paymentMode,
          reference: input.reference ?? null,
          idempotencyKey,
          remarks: input.remarks ?? null,
        },
      })
    }

    if (input.type === 'EXPENSE') {
      const expense = await transaction.expense.findUnique({ where: { id: input.expenseId } })
      if (!expense) throw new HttpError(404, 'EXPENSE_NOT_FOUND', 'Expense was not found.')
      const existingExpenseTransaction = await transaction.transaction.findUnique({ where: { expenseId: input.expenseId } })
      if (existingExpenseTransaction) {
        throw new HttpError(409, 'EXPENSE_TRANSACTION_EXISTS', 'The expense already has its linked transaction.')
      }
      const requestedDate = input.transactionDate ? toDateOnly(new Date(input.transactionDate)) : toDateOnly(expense.expenseDate)
      if (
        !decimal(input.amount).equals(expense.totalAmount) ||
        input.description !== expense.description ||
        input.paymentMode !== expense.paymentMode ||
        (input.reference ?? null) !== expense.billReference ||
        (input.remarks ?? null) !== expense.notes ||
        requestedDate !== toDateOnly(expense.expenseDate)
      ) {
        throw new HttpError(409, 'EXPENSE_TRANSACTION_MISMATCH', 'Expense transactions must match the linked expense. Update the expense record first.')
      }
      return transaction.transaction.create({
        data: {
          type: 'EXPENSE',
          transactionDate: fromDateOnly(toDateOnly(expense.expenseDate)),
          description: expense.description,
          amount: expense.totalAmount,
          paymentMode: expense.paymentMode,
          reference: expense.billReference,
          idempotencyKey,
          expenseId: expense.id,
          remarks: expense.notes,
        },
      })
    }

    const purchase = await transaction.purchase.findUnique({ where: { id: input.purchaseId }, select: { totalAmount: true } })
    if (!purchase) throw new HttpError(404, 'PURCHASE_NOT_FOUND', 'Purchase was not found.')
    const nextAmountPaid = (await amountPaidFor(transaction, input.purchaseId)).plus(input.amount)
    if (nextAmountPaid.greaterThan(purchase.totalAmount)) {
      throw new HttpError(409, 'PURCHASE_OVERPAYMENT', 'The payment exceeds the purchase balance due.')
    }
    const payment = await transaction.transaction.create({
      data: {
        type: 'PURCHASE_PAYMENT',
        transactionDate: asDate(input.transactionDate),
        description: input.description,
        amount: decimal(input.amount),
        paymentMode: input.paymentMode,
        reference: input.reference ?? null,
        idempotencyKey,
        purchaseId: input.purchaseId,
        remarks: input.remarks ?? null,
      },
    })
    await transaction.purchase.update({
      where: { id: input.purchaseId },
      data: { paymentStatus: getPaymentStatus(purchase.totalAmount, nextAmountPaid) },
    })
    return payment
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })

  return { transaction: toTransactionResponse(created), created: true }
}

export async function updateTransaction(id: string, input: UpdateTransactionInput) {
  const db = getPrismaClient()
  const updated = await db.$transaction(async (transaction) => {
    const existing = await transaction.transaction.findUnique({ where: { id } })
    if (!existing) throw new HttpError(404, 'TRANSACTION_NOT_FOUND', 'Transaction was not found.')
    const amount = decimal(input.amount)
    const transactionDate = new Date(input.transactionDate)

    if (existing.type === 'EXPENSE') {
      if (!existing.expenseId) throw new HttpError(409, 'INVALID_TRANSACTION_LINK', 'The expense transaction has no expense reference.')
      const expense = await transaction.expense.findUnique({ where: { id: existing.expenseId } })
      if (!expense) throw new HttpError(404, 'EXPENSE_NOT_FOUND', 'The linked expense was not found.')
      if (!amount.equals(expense.totalAmount)) {
        throw new HttpError(409, 'EXPENSE_AMOUNT_MISMATCH', 'Change expense amounts through PUT /api/expenses/:id so GST is recalculated.')
      }
      if (!safeExpenseMode(input.paymentMode)) {
        throw new HttpError(400, 'INVALID_EXPENSE_PAYMENT_MODE', 'Expense payment mode must be CASH, UPI, BANK_TRANSFER or CARD.')
      }
      const expenseDate = toDateOnly(transactionDate)
      const expenseData = {
        description: input.description,
        expenseDate: fromDateOnly(expenseDate),
        paymentMode: input.paymentMode,
        billReference: input.reference ?? null,
        notes: input.remarks ?? null,
      }
      await transaction.expense.update({ where: { id: expense.id }, data: expenseData })
      return transaction.transaction.update({
        where: { id },
        data: {
          description: input.description,
          transactionDate: fromDateOnly(expenseDate),
          paymentMode: input.paymentMode,
          amount,
          reference: input.reference ?? null,
          remarks: input.remarks ?? null,
        },
      })
    }

    if (existing.type === 'PURCHASE_PAYMENT') {
      if (!existing.purchaseId) throw new HttpError(409, 'INVALID_TRANSACTION_LINK', 'The purchase payment has no purchase reference.')
      const purchase = await transaction.purchase.findUnique({ where: { id: existing.purchaseId }, select: { totalAmount: true } })
      if (!purchase) throw new HttpError(404, 'PURCHASE_NOT_FOUND', 'The linked purchase was not found.')
      const nextAmountPaid = (await amountPaidFor(transaction, existing.purchaseId, id)).plus(amount)
      if (nextAmountPaid.greaterThan(purchase.totalAmount)) {
        throw new HttpError(409, 'PURCHASE_OVERPAYMENT', 'The updated payment exceeds the purchase balance due.')
      }
      const payment = await transaction.transaction.update({
        where: { id },
        data: {
          transactionDate,
          description: input.description,
          amount,
          paymentMode: input.paymentMode,
          reference: input.reference ?? null,
          remarks: input.remarks ?? null,
        },
      })
      await transaction.purchase.update({
        where: { id: existing.purchaseId },
        data: { paymentStatus: getPaymentStatus(purchase.totalAmount, nextAmountPaid) },
      })
      return payment
    }

    return transaction.transaction.update({
      where: { id },
      data: {
        transactionDate,
        description: input.description,
        amount,
        paymentMode: input.paymentMode,
        reference: input.reference ?? null,
        remarks: input.remarks ?? null,
      },
    })
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })

  return toTransactionResponse(updated)
}

export async function deleteTransaction(id: string): Promise<void> {
  const db = getPrismaClient()
  await db.$transaction(async (transaction) => {
    const existing = await transaction.transaction.findUnique({ where: { id } })
    if (!existing) throw new HttpError(404, 'TRANSACTION_NOT_FOUND', 'Transaction was not found.')

    if (existing.type === 'EXPENSE' && existing.expenseId) {
      await transaction.transaction.delete({ where: { id } })
      await transaction.expense.delete({ where: { id: existing.expenseId } })
      return
    }

    if (existing.type === 'PURCHASE_PAYMENT' && existing.purchaseId) {
      await transaction.transaction.delete({ where: { id } })
      await syncPurchaseStatus(transaction, existing.purchaseId)
      return
    }

    await transaction.transaction.delete({ where: { id } })
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
}
