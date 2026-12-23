import assert from 'node:assert/strict'
import test from 'node:test'
import { calculateTax, decimal, getPaymentStatus } from './money.js'

test('GST uses decimal arithmetic and rounds to two places', () => {
  const result = calculateTax('10.05', true, '18')
  assert.equal(result.gstAmount.toFixed(2), '1.81')
  assert.equal(result.totalAmount.toFixed(2), '11.86')
})

test('non-GST records always have zero GST', () => {
  const result = calculateTax('250.00', false, '18')
  assert.equal(result.taxMode, 'NON_GST')
  assert.equal(result.gstRate.toFixed(2), '0.00')
  assert.equal(result.gstAmount.toFixed(2), '0.00')
  assert.equal(result.totalAmount.toFixed(2), '250.00')
})

test('purchase payment status follows the exact linked payment sum', () => {
  const total = decimal('100.00')
  assert.equal(getPaymentStatus(total, decimal('0.00')), 'UNPAID')
  assert.equal(getPaymentStatus(total, decimal('40.00')), 'PARTIAL')
  assert.equal(getPaymentStatus(total, decimal('100.00')), 'PAID')
})

test('tax calculation rejects a total outside the database decimal range', () => {
  assert.throws(() => calculateTax('999999999999.99', true, '100'), { code: 'AMOUNT_OUT_OF_RANGE' })
})
