import { Prisma } from '../generated/prisma/client.js'
import { expenseCategories } from '../validators/expense.js'
import type { DashboardRange } from '../validators/dashboard.js'

export type DashboardDateBounds = { start: Date; end: Date } | null

export function getDashboardDateBounds(range: DashboardRange, now = new Date()): DashboardDateBounds {
  const year = now.getUTCFullYear()

  if (range === 'this_month') {
    return {
      start: new Date(Date.UTC(year, now.getUTCMonth(), 1)),
      end: new Date(Date.UTC(year, now.getUTCMonth() + 1, 1)),
    }
  }

  if (range === 'this_year') {
    return {
      start: new Date(Date.UTC(year, 0, 1)),
      end: new Date(Date.UTC(year + 1, 0, 1)),
    }
  }

  return null
}

export type GroupedAmount = {
  _sum: { totalAmount: Prisma.Decimal | null }
  _count: { _all: number }
}

export type ExpenseCategoryGroup = GroupedAmount & { category: string }

function amount(value: Prisma.Decimal | null | undefined): Prisma.Decimal {
  return value ?? new Prisma.Decimal(0)
}

function format(value: Prisma.Decimal): string {
  return value.toFixed(2)
}

export function buildExpenseCategoryBreakdown(rows: ExpenseCategoryGroup[]) {
  const byCategory = new Map(rows.map((row) => [row.category, row]))
  const known = new Set<string>(expenseCategories)
  const categories: Array<{ category: string; amount: string; count: number }> = expenseCategories.map((category) => {
    const row = byCategory.get(category)
    return {
      category,
      amount: format(amount(row?._sum.totalAmount)),
      count: row?._count._all ?? 0,
    }
  })

  for (const row of rows) {
    if (!known.has(row.category)) {
      categories.push({
        category: row.category,
        amount: format(amount(row._sum.totalAmount)),
        count: row._count._all,
      })
    }
  }

  const total = rows.reduce((sum, row) => sum.plus(amount(row._sum.totalAmount)), new Prisma.Decimal(0))
  const count = rows.reduce((sum, row) => sum + row._count._all, 0)

  return { categories, totalAmount: format(total), expenseCount: count }
}

export type ExpensePaymentModeGroup = GroupedAmount & {
  paymentMode: 'CASH' | 'UPI' | 'BANK_TRANSFER' | 'CARD' | 'CHEQUE' | 'OTHER'
}

export function buildPaymentModeBreakdown(rows: ExpensePaymentModeGroup[]) {
  const byMode = new Map(rows.map((row) => [row.paymentMode, row]))
  const getAmount = (mode: ExpensePaymentModeGroup['paymentMode']) => amount(byMode.get(mode)?._sum.totalAmount)
  const getCount = (mode: ExpensePaymentModeGroup['paymentMode']) => byMode.get(mode)?._count._all ?? 0

  const modes = [
    { mode: 'CASH' as const, label: 'Cash', amount: getAmount('CASH'), count: getCount('CASH') },
    { mode: 'UPI' as const, label: 'UPI', amount: getAmount('UPI'), count: getCount('UPI') },
    { mode: 'BANK_TRANSFER' as const, label: 'Bank transfer', amount: getAmount('BANK_TRANSFER'), count: getCount('BANK_TRANSFER') },
    { mode: 'CARD' as const, label: 'Card', amount: getAmount('CARD'), count: getCount('CARD') },
  ]

  const cash = getAmount('CASH')
  const online = getAmount('UPI').plus(getAmount('BANK_TRANSFER')).plus(getAmount('CARD'))
  const other = getAmount('CHEQUE').plus(getAmount('OTHER'))
  const otherCount = getCount('CHEQUE') + getCount('OTHER')
  const total = cash.plus(online).plus(other)

  return {
    modes: modes.map((item) => ({ ...item, amount: format(item.amount) })),
    cashTotal: format(cash),
    onlineTotal: format(online),
    otherTotal: format(other),
    totalAmount: format(total),
    expenseCount: rows.reduce((sum, row) => sum + row._count._all, 0),
    comparison: [
      { key: 'cash' as const, label: 'Cash', amount: format(cash), count: getCount('CASH') },
      { key: 'online' as const, label: 'Online / non-cash', amount: format(online), count: getCount('UPI') + getCount('BANK_TRANSFER') + getCount('CARD') },
      { key: 'other' as const, label: 'Other', amount: format(other), count: otherCount },
    ],
  }
}

export type PurchaseTaxGroup = GroupedAmount & { taxMode: 'GST' | 'NON_GST' }

export function buildPurchaseGstBreakdown(rows: PurchaseTaxGroup[]) {
  const byTaxMode = new Map(rows.map((row) => [row.taxMode, row]))
  const gst = byTaxMode.get('GST')
  const nonGst = byTaxMode.get('NON_GST')
  const gstValue = amount(gst?._sum.totalAmount)
  const nonGstValue = amount(nonGst?._sum.totalAmount)

  return {
    gst: { count: gst?._count._all ?? 0, invoiceValue: format(gstValue) },
    nonGst: { count: nonGst?._count._all ?? 0, invoiceValue: format(nonGstValue) },
    total: { count: (gst?._count._all ?? 0) + (nonGst?._count._all ?? 0), invoiceValue: format(gstValue.plus(nonGstValue)) },
  }
}

export function combinePaidAmounts(expenseTotals: Prisma.Decimal | null, purchasePayments: Prisma.Decimal | null): string {
  return format(amount(expenseTotals).plus(amount(purchasePayments)))
}

export function decimalFromRaw(value: unknown): Prisma.Decimal {
  if (value instanceof Prisma.Decimal) return value
  if (value === null || value === undefined) return new Prisma.Decimal(0)
  return new Prisma.Decimal(String(value))
}
