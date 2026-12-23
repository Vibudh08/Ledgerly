import type { ExpenseModel as Expense } from '../generated/prisma/models/Expense.js'
import type { PurchaseModel as Purchase } from '../generated/prisma/models/Purchase.js'
import type { TransactionModel as Transaction } from '../generated/prisma/models/Transaction.js'
import type { VendorModel as Vendor } from '../generated/prisma/models/Vendor.js'
import { Prisma } from '../generated/prisma/client.js'
import { formatAmount, toDateOnly } from './money.js'

export type VendorResponse = Omit<Vendor, 'createdAt' | 'updatedAt'> & {
  createdAt: string
  updatedAt: string
}

export type ExpenseResponse = Omit<Expense, 'expenseDate' | 'baseAmount' | 'gstRate' | 'gstAmount' | 'totalAmount' | 'createdAt' | 'updatedAt' | 'taxMode'> & {
  expenseDate: string
  amount: string
  gstApplicable: boolean
  gstRate: string
  gstAmount: string
  totalAmount: string
  createdAt: string
  updatedAt: string
}

export type TransactionResponse = Omit<Transaction, 'transactionDate' | 'amount' | 'createdAt' | 'updatedAt'> & {
  transactionDate: string
  amount: string
  createdAt: string
  updatedAt: string
}

export type PurchaseWithPayments = Purchase & { transactions: Array<{ amount: Transaction['amount'] }> }

export type PurchaseResponse = Omit<Purchase, 'purchaseDate' | 'baseAmount' | 'gstRate' | 'gstAmount' | 'totalAmount' | 'paymentStatus' | 'taxMode' | 'createdAt' | 'updatedAt'> & {
  purchaseDate: string
  taxableAmount: string
  gstApplicable: boolean
  gstRate: string
  gstAmount: string
  invoiceTotal: string
  amountPaid: string
  balanceDue: string
  paymentStatus: 'PAID' | 'PARTIAL' | 'UNPAID'
  createdAt: string
  updatedAt: string
}

export function toVendorResponse(vendor: Vendor): VendorResponse {
  return {
    ...vendor,
    createdAt: vendor.createdAt.toISOString(),
    updatedAt: vendor.updatedAt.toISOString(),
  }
}

export function toExpenseResponse(expense: Expense): ExpenseResponse {
  const { taxMode, baseAmount, gstRate, gstAmount, totalAmount, expenseDate, createdAt, updatedAt, ...rest } = expense
  return {
    ...rest,
    expenseDate: toDateOnly(expenseDate),
    amount: formatAmount(baseAmount),
    gstApplicable: taxMode === 'GST',
    gstRate: formatAmount(gstRate),
    gstAmount: formatAmount(gstAmount),
    totalAmount: formatAmount(totalAmount),
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
  }
}

export function toTransactionResponse(transaction: Transaction): TransactionResponse {
  return {
    ...transaction,
    transactionDate: transaction.transactionDate.toISOString(),
    amount: formatAmount(transaction.amount),
    createdAt: transaction.createdAt.toISOString(),
    updatedAt: transaction.updatedAt.toISOString(),
  }
}

export function toPurchaseResponse(purchase: PurchaseWithPayments): PurchaseResponse {
  const { transactions, baseAmount, gstRate, gstAmount, totalAmount, paymentStatus, taxMode, purchaseDate, createdAt, updatedAt, ...rest } = purchase
  const amountPaid = transactions.reduce((sum, transaction) => sum.plus(transaction.amount), new Prisma.Decimal(0))
  const balanceDue = totalAmount.minus(amountPaid).greaterThan(0) ? totalAmount.minus(amountPaid) : new Prisma.Decimal(0)
  return {
    ...rest,
    purchaseDate: toDateOnly(purchaseDate),
    taxableAmount: formatAmount(baseAmount),
    gstApplicable: taxMode === 'GST',
    gstRate: formatAmount(gstRate),
    gstAmount: formatAmount(gstAmount),
    invoiceTotal: formatAmount(totalAmount),
    amountPaid: formatAmount(amountPaid),
    balanceDue: formatAmount(balanceDue),
    paymentStatus,
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
  }
}
