import assert from 'node:assert/strict'
import test from 'node:test'
import { createTransactionSchema } from './transaction.js'

const fields = {
  transactionDate: '2026-12-22T10:00:00.000Z',
  description: 'Customer payment',
  amount: '100.00',
  paymentMode: 'BANK_TRANSFER',
}

test('income transaction is valid without a parent reference', () => {
  const result = createTransactionSchema.safeParse({ ...fields, type: 'INCOME' })
  assert.equal(result.success, true)
  assert.equal(createTransactionSchema.safeParse({ ...fields, type: 'INCOME', purchaseId: '6aa3ba8a-0d14-4b19-8100-bc5baaf3f95f' }).success, false)
})

test('expense and purchase payment transactions require their matching reference', () => {
  assert.equal(createTransactionSchema.safeParse({ ...fields, type: 'EXPENSE' }).success, false)
  assert.equal(createTransactionSchema.safeParse({ ...fields, type: 'EXPENSE', expenseId: '6aa3ba8a-0d14-4b19-8100-bc5baaf3f95f', purchaseId: '6aa3ba8a-0d14-4b19-8100-bc5baaf3f95f' }).success, false)
  assert.equal(createTransactionSchema.safeParse({ ...fields, type: 'PURCHASE_PAYMENT' }).success, false)
  assert.equal(createTransactionSchema.safeParse({ ...fields, type: 'PURCHASE_PAYMENT', purchaseId: 'not-a-uuid' }).success, false)
})
