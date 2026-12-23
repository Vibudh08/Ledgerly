import assert from 'node:assert/strict'
import test from 'node:test'
import { createExpenseSchema } from './expense.js'

const baseExpense = {
  expenseDate: '2026-12-22',
  description: 'Electricity bill',
  category: 'Electricity',
  amount: '100.00',
  paymentMode: 'UPI',
  gstApplicable: true,
  gstRate: '18',
}

test('expense request accepts GST and non-GST records', () => {
  assert.equal(createExpenseSchema.safeParse(baseExpense).success, true)
  assert.equal(createExpenseSchema.safeParse({ ...baseExpense, gstApplicable: false, gstRate: '0' }).success, true)
})

test('expense request rejects tax on a non-GST record and a zero amount', () => {
  assert.equal(createExpenseSchema.safeParse({ ...baseExpense, gstApplicable: false, gstRate: '18' }).success, false)
  assert.equal(createExpenseSchema.safeParse({ ...baseExpense, amount: '0' }).success, false)
})
