import { Prisma } from '../generated/prisma/client.js'
import { getPrismaClient } from '../config/prisma.js'
import { formatAmount } from './money.js'
import {
  buildExpenseCategoryBreakdown,
  buildPaymentModeBreakdown,
  buildPurchaseGstBreakdown,
  combinePaidAmounts,
  decimalFromRaw,
  getDashboardDateBounds,
} from './dashboard-aggregation.js'
import type { DashboardRange } from '../validators/dashboard.js'

function expenseWhere(bounds: ReturnType<typeof getDashboardDateBounds>): Prisma.ExpenseWhereInput {
  return bounds ? { expenseDate: { gte: bounds.start, lt: bounds.end } } : {}
}

function purchaseWhere(bounds: ReturnType<typeof getDashboardDateBounds>): Prisma.PurchaseWhereInput {
  return bounds ? { purchaseDate: { gte: bounds.start, lt: bounds.end } } : {}
}

type DashboardSummaryRow = {
  expenseTotal: unknown
  expenseCount: number
  purchaseTotal: unknown
  purchaseCount: number
  paymentTotal: unknown
  paymentCount: number
  outstanding: unknown
}

function expenseDateSql(bounds: ReturnType<typeof getDashboardDateBounds>) {
  return bounds
    ? Prisma.sql`WHERE "expenseDate" >= ${bounds.start} AND "expenseDate" < ${bounds.end}`
    : Prisma.empty
}

function purchaseDateSql(bounds: ReturnType<typeof getDashboardDateBounds>) {
  return bounds
    ? Prisma.sql`WHERE "purchaseDate" >= ${bounds.start} AND "purchaseDate" < ${bounds.end}`
    : Prisma.empty
}

function balancePurchaseDateSql(bounds: ReturnType<typeof getDashboardDateBounds>) {
  return bounds
    ? Prisma.sql`WHERE purchase_record."purchaseDate" >= ${bounds.start} AND purchase_record."purchaseDate" < ${bounds.end}`
    : Prisma.empty
}

function paymentDateSql(bounds: ReturnType<typeof getDashboardDateBounds>) {
  return bounds
    ? Prisma.sql`AND "transactionDate" >= ${bounds.start} AND "transactionDate" < ${bounds.end}`
    : Prisma.empty
}

export async function getDashboardSummary(range: DashboardRange) {
  const bounds = getDashboardDateBounds(range)
  const rows = await getPrismaClient().$queryRaw<DashboardSummaryRow[]>(Prisma.sql`
    SELECT
      (SELECT COALESCE(SUM("totalAmount"), 0)::text FROM "Expense" ${expenseDateSql(bounds)}) AS "expenseTotal",
      (SELECT COUNT(*)::int FROM "Expense" ${expenseDateSql(bounds)}) AS "expenseCount",
      (SELECT COALESCE(SUM("totalAmount"), 0)::text FROM "Purchase" ${purchaseDateSql(bounds)}) AS "purchaseTotal",
      (SELECT COUNT(*)::int FROM "Purchase" ${purchaseDateSql(bounds)}) AS "purchaseCount",
      (
        SELECT COALESCE(SUM("amount"), 0)::text
        FROM "Transaction"
        WHERE "type" = 'PURCHASE_PAYMENT' ${paymentDateSql(bounds)}
      ) AS "paymentTotal",
      (
        SELECT COUNT(*)::int
        FROM "Transaction"
        WHERE "type" = 'PURCHASE_PAYMENT' ${paymentDateSql(bounds)}
      ) AS "paymentCount",
      (
        SELECT COALESCE(SUM(GREATEST(purchase_record."totalAmount" - COALESCE(payment_totals."amountPaid", 0), 0)), 0)::text
        FROM "Purchase" AS purchase_record
        LEFT JOIN (
          SELECT "purchaseId", SUM("amount") AS "amountPaid"
          FROM "Transaction"
          WHERE "type" = 'PURCHASE_PAYMENT'
          GROUP BY "purchaseId"
        ) AS payment_totals ON payment_totals."purchaseId" = purchase_record."id"
        ${balancePurchaseDateSql(bounds)}
      ) AS "outstanding"
  `)

  const summary = rows[0]
  const expenseTotal = decimalFromRaw(summary?.expenseTotal)
  const purchaseTotal = decimalFromRaw(summary?.purchaseTotal)
  const paymentTotal = decimalFromRaw(summary?.paymentTotal)

  return {
    range,
    totalExpenses: formatAmount(expenseTotal),
    totalPurchases: formatAmount(purchaseTotal),
    totalAmountPaid: combinePaidAmounts(expenseTotal, paymentTotal),
    totalOutstandingPayments: formatAmount(decimalFromRaw(summary?.outstanding)),
    expenseCount: summary?.expenseCount ?? 0,
    purchaseCount: summary?.purchaseCount ?? 0,
    purchasePaymentCount: summary?.paymentCount ?? 0,
  }
}

export async function getExpenseBreakdown(range: DashboardRange) {
  const rows = await getPrismaClient().expense.groupBy({
    by: ['category'],
    where: expenseWhere(getDashboardDateBounds(range)),
    _sum: { totalAmount: true },
    _count: { _all: true },
  })

  return { range, ...buildExpenseCategoryBreakdown(rows) }
}

export async function getPaymentModeBreakdown(range: DashboardRange) {
  const rows = await getPrismaClient().expense.groupBy({
    by: ['paymentMode'],
    where: expenseWhere(getDashboardDateBounds(range)),
    _sum: { totalAmount: true },
    _count: { _all: true },
  })

  return { range, ...buildPaymentModeBreakdown(rows) }
}

export async function getPurchaseGstBreakdown(range: DashboardRange) {
  const rows = await getPrismaClient().purchase.groupBy({
    by: ['taxMode'],
    where: purchaseWhere(getDashboardDateBounds(range)),
    _sum: { totalAmount: true },
    _count: { _all: true },
  })

  return { range, ...buildPurchaseGstBreakdown(rows) }
}
