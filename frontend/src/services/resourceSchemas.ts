import { z } from 'zod'

const nullableText = z.string().nullable()

export const vendorSchema = z.object({
  id: z.uuid(), name: z.string(), phone: z.string(), gstin: nullableText,
  registrationStatus: z.enum(['REGISTERED', 'UNREGISTERED', 'COMPOSITION', 'UNKNOWN']),
  address: z.string(), email: nullableText, createdAt: z.iso.datetime(), updatedAt: z.iso.datetime(),
})

export const expenseSchema = z.object({
  id: z.uuid(), expenseDate: z.iso.date(), description: z.string(),
  category: z.enum(['Rent', 'Electricity', 'Internet', 'Travel', 'Stationery', 'Maintenance', 'Employee Expenses', 'Miscellaneous']),
  amount: z.string(), gstApplicable: z.boolean(), gstRate: z.string(), gstAmount: z.string(), totalAmount: z.string(),
  paymentMode: z.enum(['CASH', 'UPI', 'BANK_TRANSFER', 'CARD']), billReference: nullableText, notes: nullableText,
  gstin: nullableText, createdAt: z.iso.datetime(), updatedAt: z.iso.datetime(),
})

export const purchaseSchema = z.object({
  id: z.uuid(), vendorId: z.uuid(), invoiceNumber: nullableText, category: z.string(), purchaseDate: z.iso.date(),
  taxableAmount: z.string(), gstApplicable: z.boolean(), gstRate: z.string(), gstAmount: z.string(), invoiceTotal: z.string(),
  amountPaid: z.string(), balanceDue: z.string(), paymentStatus: z.enum(['PAID', 'PARTIAL', 'UNPAID']), notes: nullableText,
  createdAt: z.iso.datetime(), updatedAt: z.iso.datetime(),
})

export const transactionSchema = z.object({
  id: z.uuid(), type: z.enum(['INCOME', 'EXPENSE', 'PURCHASE_PAYMENT']), transactionDate: z.iso.datetime({ offset: true }),
  description: z.string(), amount: z.string(), paymentMode: z.enum(['CASH', 'UPI', 'BANK_TRANSFER', 'CARD', 'CHEQUE', 'OTHER']),
  reference: nullableText, idempotencyKey: z.uuid(), purchaseId: z.uuid().nullable(), expenseId: z.uuid().nullable(),
  remarks: nullableText, createdAt: z.iso.datetime(), updatedAt: z.iso.datetime(),
})

export type VendorResponse = z.infer<typeof vendorSchema>
export type ExpenseResponse = z.infer<typeof expenseSchema>
export type PurchaseResponse = z.infer<typeof purchaseSchema>
export type TransactionResponse = z.infer<typeof transactionSchema>
