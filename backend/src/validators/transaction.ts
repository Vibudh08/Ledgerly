import { z } from 'zod'
import { decimalInputSchema, timestampSchema } from './common.js'

const transactionPaymentModeSchema = z.enum(['CASH', 'UPI', 'BANK_TRANSFER', 'CARD', 'CHEQUE', 'OTHER'])

const sharedFields = {
  transactionDate: timestampSchema.optional(),
  description: z.string().trim().min(1).max(200),
  amount: decimalInputSchema.refine((value) => !/^0+(?:\.0{1,2})?$/.test(value), 'Transaction amount must be greater than zero.'),
  paymentMode: transactionPaymentModeSchema,
  reference: z.string().trim().max(120).nullable().optional(),
  remarks: z.string().trim().max(2_000).nullable().optional(),
}

export const createTransactionSchema = z.discriminatedUnion('type', [
  z.object({ ...sharedFields, type: z.literal('INCOME') }).strict(),
  z.object({ ...sharedFields, type: z.literal('EXPENSE'), expenseId: z.uuid() }).strict(),
  z.object({ ...sharedFields, type: z.literal('PURCHASE_PAYMENT'), purchaseId: z.uuid() }).strict(),
])

export const updateTransactionSchema = z.object({
  transactionDate: timestampSchema,
  description: z.string().trim().min(1).max(200),
  amount: decimalInputSchema.refine((value) => !/^0+(?:\.0{1,2})?$/.test(value), 'Transaction amount must be greater than zero.'),
  paymentMode: transactionPaymentModeSchema,
  reference: z.string().trim().max(120).nullable().optional(),
  remarks: z.string().trim().max(2_000).nullable().optional(),
}).strict()

export const idempotencyKeySchema = z.uuid()
