import assert from 'node:assert/strict'
import test from 'node:test'
import { Prisma } from '../generated/prisma/client.js'
import {
  buildExpenseCategoryBreakdown,
  buildPaymentModeBreakdown,
  buildPurchaseGstBreakdown,
  combinePaidAmounts,
  decimalFromRaw,
  getDashboardDateBounds,
} from './dashboard-aggregation.js'

test('all-time dashboard has no date bounds', () => {
  assert.equal(getDashboardDateBounds('all_time', new Date('2026-12-23T10:00:00.000Z')), null)
})

test('this-month range uses UTC calendar boundaries and rolls over December', () => {
  const bounds = getDashboardDateBounds('this_month', new Date('2026-12-23T10:00:00.000Z'))
  assert.equal(bounds?.start.toISOString(), '2026-12-01T00:00:00.000Z')
  assert.equal(bounds?.end.toISOString(), '2027-01-01T00:00:00.000Z')
})

test('this-year range uses the current UTC calendar year', () => {
  const bounds = getDashboardDateBounds('this_year', new Date('2026-06-12T10:00:00.000Z'))
  assert.equal(bounds?.start.toISOString(), '2026-01-01T00:00:00.000Z')
  assert.equal(bounds?.end.toISOString(), '2027-01-01T00:00:00.000Z')
})

test('empty category and GST aggregates return labelled zero values', () => {
  const expenses = buildExpenseCategoryBreakdown([])
  const paymentModes = buildPaymentModeBreakdown([])
  const purchases = buildPurchaseGstBreakdown([])

  assert.equal(expenses.expenseCount, 0)
  assert.equal(expenses.totalAmount, '0.00')
  assert.equal(expenses.categories.length, 8)
  assert.ok(expenses.categories.every((row) => row.amount === '0.00' && row.count === 0))
  assert.equal(paymentModes.totalAmount, '0.00')
  assert.equal(paymentModes.cashTotal, '0.00')
  assert.equal(paymentModes.onlineTotal, '0.00')
  assert.deepEqual(purchases, {
    gst: { count: 0, invoiceValue: '0.00' },
    nonGst: { count: 0, invoiceValue: '0.00' },
    total: { count: 0, invoiceValue: '0.00' },
  })
})

test('empty summary amount and outstanding raw values are formatted as zero', () => {
  assert.equal(combinePaidAmounts(null, null), '0.00')
  assert.equal(decimalFromRaw(null).toFixed(2), '0.00')
})

test('category aggregation uses exact decimals and retains categories outside the known list', () => {
  const result = buildExpenseCategoryBreakdown([
    { category: 'Rent', _sum: { totalAmount: new Prisma.Decimal('125.10') }, _count: { _all: 2 } },
    { category: 'Legacy category', _sum: { totalAmount: new Prisma.Decimal('0.20') }, _count: { _all: 1 } },
  ])

  assert.equal(result.totalAmount, '125.30')
  assert.equal(result.expenseCount, 3)
  assert.equal(result.categories.find((row) => row.category === 'Rent')?.amount, '125.10')
  assert.equal(result.categories.at(-1)?.category, 'Legacy category')
})

test('cash and online comparison groups UPI, bank transfer and card without losing other modes', () => {
  const result = buildPaymentModeBreakdown([
    { paymentMode: 'CASH', _sum: { totalAmount: new Prisma.Decimal('100.00') }, _count: { _all: 1 } },
    { paymentMode: 'UPI', _sum: { totalAmount: new Prisma.Decimal('20.25') }, _count: { _all: 2 } },
    { paymentMode: 'BANK_TRANSFER', _sum: { totalAmount: new Prisma.Decimal('30.00') }, _count: { _all: 1 } },
    { paymentMode: 'CARD', _sum: { totalAmount: new Prisma.Decimal('10.00') }, _count: { _all: 1 } },
    { paymentMode: 'CHEQUE', _sum: { totalAmount: new Prisma.Decimal('5.00') }, _count: { _all: 1 } },
  ])

  assert.equal(result.cashTotal, '100.00')
  assert.equal(result.onlineTotal, '60.25')
  assert.equal(result.otherTotal, '5.00')
  assert.equal(result.totalAmount, '165.25')
  assert.equal(result.comparison[1].count, 4)
})

test('amount paid adds expense totals and purchase payments only, excluding expense mirrors and income', () => {
  assert.equal(combinePaidAmounts(new Prisma.Decimal('118.00'), new Prisma.Decimal('40.25')), '158.25')
})

test('GST purchase values are grouped from canonical purchase totals', () => {
  const result = buildPurchaseGstBreakdown([
    { taxMode: 'GST', _sum: { totalAmount: new Prisma.Decimal('118.00') }, _count: { _all: 1 } },
    { taxMode: 'NON_GST', _sum: { totalAmount: new Prisma.Decimal('200.00') }, _count: { _all: 2 } },
  ])

  assert.deepEqual(result, {
    gst: { count: 1, invoiceValue: '118.00' },
    nonGst: { count: 2, invoiceValue: '200.00' },
    total: { count: 3, invoiceValue: '318.00' },
  })
})
