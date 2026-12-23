import { z } from 'zod'

const amountPattern = /^(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/
const ratePattern = /^(?:0|[1-9]\d{0,2})(?:\.\d{1,2})?$/
const gstinPattern = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/

function positiveAmount(value: string): boolean {
  if (!amountPattern.test(value)) return false
  const [whole, fraction = ''] = value.split('.')
  return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0')) > 0n
}

function validRate(value: string): boolean {
  if (!ratePattern.test(value)) return false
  const [whole, fraction = ''] = value.split('.')
  const rateInHundredths = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'))
  return rateInHundredths <= 10_000n
}

function rateInHundredths(value: string): bigint {
  const [whole, fraction = ''] = value.split('.')
  return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'))
}

const amountSchema = z.string().trim().refine(positiveAmount, 'Enter an amount greater than zero with up to two decimal places.')
const rateSchema = z.string().trim().refine(validRate, 'Enter a GST rate from 0 to 100 with up to two decimal places.')
const dateSchema = z.iso.date()

export const vendorFormSchema = z.object({
  name: z.string().trim().min(1, 'Vendor name is required.').max(160),
  phone: z.string().trim().min(1, 'Contact number is required.').max(30).refine((value) => /\d/.test(value), 'Enter a contact number containing a digit.'),
  gstin: z.string().trim().toUpperCase().refine((value) => value === '' || gstinPattern.test(value), 'Enter a valid 15-character GSTIN.').optional(),
  registrationStatus: z.enum(['REGISTERED', 'UNREGISTERED', 'COMPOSITION', 'UNKNOWN']),
  address: z.string().trim().min(1, 'Address is required.').max(2_000),
  email: z.union([z.literal(''), z.email()]).optional(),
})

export const expenseCategories = ['Rent', 'Electricity', 'Internet', 'Travel', 'Stationery', 'Maintenance', 'Employee Expenses', 'Miscellaneous'] as const
export const expensePaymentModes = ['CASH', 'UPI', 'BANK_TRANSFER', 'CARD'] as const
export const transactionPaymentModes = [...expensePaymentModes, 'CHEQUE', 'OTHER'] as const

export const expenseFormSchema = z.object({
  expenseDate: dateSchema,
  description: z.string().trim().min(1, 'Description is required.').max(200),
  category: z.enum(expenseCategories),
  amount: amountSchema,
  paymentMode: z.enum(expensePaymentModes),
  gstApplicable: z.boolean(),
  gstRate: rateSchema,
  billReference: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(2_000).optional(),
}).superRefine((value, context) => {
  if (!value.gstApplicable && rateInHundredths(value.gstRate) !== 0n) {
    context.addIssue({ code: 'custom', path: ['gstRate'], message: 'Set the GST rate to 0 for a non-GST expense.' })
  }
})

export const purchaseFormSchema = z.object({
  purchaseDate: dateSchema,
  vendorId: z.uuid('Select a vendor.'),
  invoiceNumber: z.string().trim().min(1, 'Invoice number is required.').max(100),
  category: z.string().trim().min(1, 'Purchase category is required.').max(80),
  taxableAmount: amountSchema,
  gstApplicable: z.boolean(),
  gstRate: rateSchema,
  notes: z.string().trim().max(2_000).optional(),
}).superRefine((value, context) => {
  if (!value.gstApplicable && rateInHundredths(value.gstRate) !== 0n) {
    context.addIssue({ code: 'custom', path: ['gstRate'], message: 'Set the GST rate to 0 for a non-GST purchase.' })
  }
})

const transactionFields = {
  transactionDate: dateSchema,
  description: z.string().trim().min(1, 'Description is required.').max(200),
  amount: amountSchema,
  paymentMode: z.enum(transactionPaymentModes),
  reference: z.string().trim().max(120).optional(),
  remarks: z.string().trim().max(2_000).optional(),
}

export const transactionCreateFormSchema = z.discriminatedUnion('type', [
  z.object({ ...transactionFields, type: z.literal('INCOME') }).strict(),
  z.object({ ...transactionFields, type: z.literal('EXPENSE'), expenseId: z.uuid('Select an expense.') }).strict(),
  z.object({ ...transactionFields, type: z.literal('PURCHASE_PAYMENT'), purchaseId: z.uuid('Select a purchase.') }).strict(),
])

export const transactionUpdateFormSchema = z.object(transactionFields)
