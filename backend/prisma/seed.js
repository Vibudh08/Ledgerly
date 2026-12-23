import 'dotenv/config'
import { Prisma, PrismaClient } from '../dist/generated/prisma/client.js'
import { PrismaPg } from '@prisma/adapter-pg'
import { calculateTax, getPaymentStatus } from '../dist/services/money.js'

const seedMarker = 'phase5-sample-seed:v1'

function seedId(namespace, index) {
  return `${namespace}-0000-4000-8000-${String(index).padStart(12, '0')}`
}

function daysAgo(days) {
  const date = new Date()
  date.setUTCHours(0, 0, 0, 0)
  date.setUTCDate(date.getUTCDate() - days)
  return date
}

function owned(existing, isOwned, entity, id) {
  if (existing && !isOwned(existing)) {
    throw new Error(`Seed ID collision for ${entity} ${id}; no data was changed.`)
  }
}

const vendors = Array.from({ length: 5 }, (_, index) => {
  const number = index + 1
  return {
    id: seedId('50000000', number),
    name: `P5 Sample Vendor ${String(number).padStart(2, '0')}`,
    phone: `000000${String(number).padStart(4, '0')}`,
    gstin: null,
    registrationStatus: number % 2 === 0 ? 'UNREGISTERED' : 'UNKNOWN',
    address: `${seedMarker}; fictional sample address ${number}, Jaipur, Rajasthan`,
    email: `p5-vendor-${String(number).padStart(2, '0')}@example.invalid`,
  }
})

const expenseModes = ['CASH', 'UPI', 'BANK_TRANSFER', 'CARD']
const expenseCategories = [
  'Rent', 'Electricity', 'Internet', 'Travel', 'Stationery', 'Maintenance', 'Employee Expenses', 'Miscellaneous',
  'Rent', 'Electricity', 'Internet', 'Travel', 'Stationery', 'Maintenance', 'Miscellaneous',
]
const expenseAmounts = ['42000.00', '3850.00', '1499.00', '2750.00', '1820.00', '6300.00', '12000.00', '2400.00', '42000.00', '4100.00', '1499.00', '3200.00', '2050.00', '5700.00', '1950.00']
const expenseOffsets = [400, 240, 60, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]

const expenses = expenseCategories.map((category, index) => {
  const number = index + 1
  const gstApplicable = index % 2 === 0
  const amount = expenseAmounts[index]
  const tax = calculateTax(amount, gstApplicable, gstApplicable ? '18.00' : '0.00')
  const description = `P5 Sample | ${category} ${String(number).padStart(2, '0')}`
  const notes = `${seedMarker}; safely repeatable dashboard demonstration record.`

  return {
    id: seedId('50000000', 100 + number),
    mirrorId: seedId('52000000', number),
    mirrorKey: seedId('53000000', number),
    description,
    category,
    expenseDate: daysAgo(expenseOffsets[index]),
    paymentMode: expenseModes[index % expenseModes.length],
    tax,
    baseAmount: new Prisma.Decimal(amount),
    billReference: `P5-SAMPLE-BILL-${String(number).padStart(3, '0')}`,
    notes,
  }
})

const purchaseDefinitions = [
  { vendor: 0, category: 'Office supplies', base: '12800.00', gst: true, days: 400, payment: 'BANK_TRANSFER', paidRatio: 1 },
  { vendor: 1, category: 'Equipment', base: '54000.00', gst: false, days: 240, payment: 'UPI', paidRatio: 1 },
  { vendor: 2, category: 'Maintenance', base: '18500.00', gst: true, days: 60, payment: 'CARD', paidRatio: 1 },
  { vendor: 3, category: 'Stationery', base: '8200.00', gst: false, days: 11, payment: 'CASH', paidRatio: 0.6 },
  { vendor: 4, category: 'Internet hardware', base: '26750.00', gst: true, days: 10, payment: 'CHEQUE', paidRatio: 0.35 },
  { vendor: 0, category: 'Furniture', base: '31500.00', gst: false, days: 9, payment: 'BANK_TRANSFER', paidRatio: 0.5 },
  { vendor: 1, category: 'Travel supplies', base: '6700.00', gst: true, days: 8, payment: null, paidRatio: 0 },
  { vendor: 2, category: 'Cleaning supplies', base: '4300.00', gst: false, days: 7, payment: null, paidRatio: 0 },
]

const purchases = purchaseDefinitions.map((definition, index) => {
  const number = index + 1
  const tax = calculateTax(definition.base, definition.gst, definition.gst ? '18.00' : '0.00')
  const paidAmount = definition.paidRatio === 0
    ? new Prisma.Decimal(0)
    : definition.paidRatio === 1
      ? tax.totalAmount
      : tax.totalAmount.mul(String(definition.paidRatio * 100)).div(100).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP)

  return {
    id: seedId('50000000', 200 + number),
    vendorId: vendors[definition.vendor].id,
    invoiceNumber: `P5-SAMPLE-INV-${String(number).padStart(3, '0')}`,
    category: definition.category,
    purchaseDate: daysAgo(definition.days),
    tax,
    baseAmount: new Prisma.Decimal(definition.base),
    paymentMode: definition.payment,
    paidAmount,
    paymentDate: daysAgo(Math.max(definition.days - 1, 0)),
    notes: `${seedMarker}; fictional sample invoice ${number}.`,
  }
})

const purchasePayments = purchases.filter((purchase) => purchase.paymentMode !== null).map((purchase, index) => ({
  id: seedId('51000000', index + 1),
  idempotencyKey: seedId('54000000', index + 1),
  purchaseId: purchase.id,
  transactionDate: new Date(`${purchase.paymentDate.toISOString().slice(0, 10)}T12:00:00.000Z`),
  description: `P5 Sample | Payment for ${purchase.invoiceNumber}`,
  amount: purchase.paidAmount,
  paymentMode: purchase.paymentMode,
  reference: `P5-SAMPLE-PAY-${String(index + 1).padStart(3, '0')}`,
  remarks: `${seedMarker}; explicit purchase payment sample.`,
}))

const incomeDefinitions = [
  { amount: '8500.00', mode: 'BANK_TRANSFER', days: 0, description: 'P5 Sample | Client settlement' },
  { amount: '3200.00', mode: 'UPI', days: 6, description: 'P5 Sample | Service income' },
  { amount: '12500.00', mode: 'CARD', days: 18, description: 'P5 Sample | Project milestone' },
  { amount: '4600.00', mode: 'CASH', days: 100, description: 'P5 Sample | Consultation income' },
]

const incomes = incomeDefinitions.map((income, index) => ({
  id: seedId('51000000', 20 + index),
  idempotencyKey: seedId('54000000', 20 + index),
  type: 'INCOME',
  transactionDate: new Date(`${daysAgo(income.days).toISOString().slice(0, 10)}T12:00:00.000Z`),
  description: income.description,
  amount: new Prisma.Decimal(income.amount),
  paymentMode: income.mode,
  reference: `P5-SAMPLE-RECEIPT-${String(index + 1).padStart(3, '0')}`,
  remarks: `${seedMarker}; explicit income transaction sample.`,
}))

const explicitTransactions = [...purchasePayments, ...incomes]
const connectionString = process.env.DATABASE_URL

if (!connectionString) {
  throw new Error('DATABASE_URL is not configured; the Phase 5 sample seed was not run.')
}

const adapter = new PrismaPg({ connectionString })
const prisma = new PrismaClient({ adapter })

try {
  await prisma.$transaction(async (tx) => {
    const existingVendors = await tx.vendor.findMany({ where: { id: { in: vendors.map(({ id }) => id) } } })
    const existingExpenses = await tx.expense.findMany({ where: { id: { in: expenses.map(({ id }) => id) } } })
    const existingPurchases = await tx.purchase.findMany({ where: { id: { in: purchases.map(({ id }) => id) } } })
    const transactionIds = [...expenses.map(({ mirrorId }) => mirrorId), ...explicitTransactions.map(({ id }) => id)]
    const idempotencyKeys = [...expenses.map(({ mirrorKey }) => mirrorKey), ...explicitTransactions.map(({ idempotencyKey }) => idempotencyKey)]
    const existingTransactions = await tx.transaction.findMany({
      where: { OR: [{ id: { in: transactionIds } }, { idempotencyKey: { in: idempotencyKeys } }, { expenseId: { in: expenses.map(({ id }) => id) } }] },
    })
    const invoiceCollisions = await tx.purchase.findMany({
      where: { OR: purchases.map(({ vendorId, invoiceNumber }) => ({ vendorId, invoiceNumber })) },
      select: { id: true, vendorId: true, invoiceNumber: true },
    })

    for (const existing of existingVendors) owned(existing, (record) => record.address.startsWith(seedMarker), 'vendor', existing.id)
    for (const existing of existingExpenses) owned(existing, (record) => record.notes?.startsWith(seedMarker) === true, 'expense', existing.id)
    for (const existing of existingPurchases) owned(existing, (record) => record.notes?.startsWith(seedMarker) === true, 'purchase', existing.id)
    for (const existing of existingTransactions) {
      owned(existing, (record) => record.remarks?.startsWith(seedMarker) === true, 'transaction', existing.id)
      const expected = transactionIds.includes(existing.id)
      if (!expected) throw new Error(`A seed relationship is already linked to transaction ${existing.id}; no data was changed.`)
    }
    for (const collision of invoiceCollisions) {
      const expected = purchases.some((purchase) => purchase.id === collision.id && purchase.vendorId === collision.vendorId && purchase.invoiceNumber === collision.invoiceNumber)
      if (!expected) throw new Error(`A sample invoice reference is already used by purchase ${collision.id}; no data was changed.`)
    }

    for (const vendor of vendors) {
      await tx.vendor.upsert({ where: { id: vendor.id }, create: vendor, update: vendor })
    }

    for (const expense of expenses) {
      const data = {
        description: expense.description,
        category: expense.category,
        expenseDate: expense.expenseDate,
        taxMode: expense.tax.taxMode,
        paymentMode: expense.paymentMode,
        baseAmount: expense.baseAmount,
        gstRate: expense.tax.gstRate,
        gstAmount: expense.tax.gstAmount,
        totalAmount: expense.tax.totalAmount,
        billReference: expense.billReference,
        notes: expense.notes,
      }
      await tx.expense.upsert({ where: { id: expense.id }, create: { id: expense.id, ...data }, update: data })

      const mirror = {
        type: 'EXPENSE',
        transactionDate: expense.expenseDate,
        description: expense.description,
        amount: expense.tax.totalAmount,
        paymentMode: expense.paymentMode,
        reference: expense.billReference,
        idempotencyKey: expense.mirrorKey,
        remarks: expense.notes,
      }
      await tx.transaction.upsert({
        where: { expenseId: expense.id },
        create: { id: expense.mirrorId, ...mirror, expense: { connect: { id: expense.id } } },
        update: { ...mirror, expense: { connect: { id: expense.id } } },
      })
    }

    for (const purchase of purchases) {
      const data = {
        vendorId: purchase.vendorId,
        invoiceNumber: purchase.invoiceNumber,
        category: purchase.category,
        purchaseDate: purchase.purchaseDate,
        taxMode: purchase.tax.taxMode,
        gstRate: purchase.tax.gstRate,
        baseAmount: purchase.baseAmount,
        gstAmount: purchase.tax.gstAmount,
        totalAmount: purchase.tax.totalAmount,
        paymentStatus: getPaymentStatus(purchase.tax.totalAmount, purchase.paidAmount),
        notes: purchase.notes,
      }
      await tx.purchase.upsert({ where: { id: purchase.id }, create: { id: purchase.id, ...data }, update: data })
    }

    for (const payment of purchasePayments) {
      const { purchaseId, ...paymentData } = payment
      await tx.transaction.upsert({
        where: { id: payment.id },
        create: { ...paymentData, type: 'PURCHASE_PAYMENT', purchase: { connect: { id: purchaseId } } },
        update: {
          type: 'PURCHASE_PAYMENT',
          idempotencyKey: payment.idempotencyKey,
          transactionDate: payment.transactionDate,
          description: payment.description,
          amount: payment.amount,
          paymentMode: payment.paymentMode,
          reference: payment.reference,
          remarks: payment.remarks,
          purchase: { connect: { id: purchaseId } },
        },
      })
    }

    for (const income of incomes) {
      await tx.transaction.upsert({
        where: { id: income.id },
        create: income,
        update: {
          type: 'INCOME',
          idempotencyKey: income.idempotencyKey,
          transactionDate: income.transactionDate,
          description: income.description,
          amount: income.amount,
          paymentMode: income.paymentMode,
          reference: income.reference,
          remarks: income.remarks,
        },
      })
    }
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 60_000, maxWait: 10_000 })

  console.log(JSON.stringify({
    result: 'Phase 5 sample data seeded safely.',
    vendors: vendors.length,
    expenses: expenses.length,
    purchases: purchases.length,
    explicitTransactions: explicitTransactions.length,
    expenseMirrorTransactions: expenses.length,
  }))
} finally {
  await prisma.$disconnect()
}
