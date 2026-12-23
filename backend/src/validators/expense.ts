import { z } from 'zod'
import { dateOnlySchema, decimalInputSchema, hasNonZeroRate, taxInputFields } from './common.js'

export const expenseCategories = [
  'Rent',
  'Electricity',
  'Internet',
  'Travel',
  'Stationery',
  'Maintenance',
  'Employee Expenses',
  'Miscellaneous',
] as const

const expenseFields = {
  expenseDate: dateOnlySchema,
  description: z.string().trim().min(1).max(200),
  category: z.enum(expenseCategories),
  amount: decimalInputSchema.refine((value) => !/^0+(?:\.0{1,2})?$/.test(value), 'Amount must be greater than zero.'),
  paymentMode: z.enum(['CASH', 'UPI', 'BANK_TRANSFER', 'CARD']),
  ...taxInputFields,
  billReference: z.string().trim().max(120).nullable().optional(),
  notes: z.string().trim().max(2_000).nullable().optional(),
}

export const createExpenseSchema = z.object(expenseFields).superRefine((value, context) => {
  if (!value.gstApplicable && hasNonZeroRate(value.gstRate)) {
    context.addIssue({ code: 'custom', path: ['gstRate'], message: 'Non-GST expenses must use a zero GST rate.' })
  }
})

export const updateExpenseSchema = createExpenseSchema
