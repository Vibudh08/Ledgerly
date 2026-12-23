import { z } from 'zod'

const dashboardRangeSchema = z.enum(['all_time', 'this_month', 'this_year'])
const amountSchema = z.string().regex(/^\d{1,12}\.\d{2}$/)
const countSchema = z.number().int().nonnegative()

export const dashboardSummarySchema = z.object({
  range: dashboardRangeSchema,
  totalExpenses: amountSchema,
  totalPurchases: amountSchema,
  totalAmountPaid: amountSchema,
  totalOutstandingPayments: amountSchema,
  expenseCount: countSchema,
  purchaseCount: countSchema,
  purchasePaymentCount: countSchema,
})

export const dashboardExpenseBreakdownSchema = z.object({
  range: dashboardRangeSchema,
  totalAmount: amountSchema,
  expenseCount: countSchema,
  categories: z.array(z.object({ category: z.string(), amount: amountSchema, count: countSchema })),
})

export const dashboardPaymentModeSchema = z.object({
  range: dashboardRangeSchema,
  totalAmount: amountSchema,
  expenseCount: countSchema,
  cashTotal: amountSchema,
  onlineTotal: amountSchema,
  otherTotal: amountSchema,
  modes: z.array(z.object({
    mode: z.enum(['CASH', 'UPI', 'BANK_TRANSFER', 'CARD']),
    label: z.string(),
    amount: amountSchema,
    count: countSchema,
  })),
  comparison: z.array(z.object({
    key: z.enum(['cash', 'online', 'other']),
    label: z.string(),
    amount: amountSchema,
    count: countSchema,
  })),
})

export const dashboardPurchaseGstSchema = z.object({
  range: dashboardRangeSchema,
  gst: z.object({ count: countSchema, invoiceValue: amountSchema }),
  nonGst: z.object({ count: countSchema, invoiceValue: amountSchema }),
  total: z.object({ count: countSchema, invoiceValue: amountSchema }),
})

export type DashboardRange = z.infer<typeof dashboardRangeSchema>
export type DashboardSummary = z.infer<typeof dashboardSummarySchema>
export type DashboardExpenseBreakdown = z.infer<typeof dashboardExpenseBreakdownSchema>
export type DashboardPaymentModeBreakdown = z.infer<typeof dashboardPaymentModeSchema>
export type DashboardPurchaseGstBreakdown = z.infer<typeof dashboardPurchaseGstSchema>
