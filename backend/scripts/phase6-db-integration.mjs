import 'dotenv/config'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { Prisma } from '../dist/generated/prisma/client.js'
import { createApp } from '../dist/app.js'
import { getPrismaClient } from '../dist/config/prisma.js'

if (process.env.PHASE6_RUN_ISOLATED_DB_TESTS !== '1') {
  throw new Error('Set PHASE6_RUN_ISOLATED_DB_TESTS=1 to opt in to isolated live database records.')
}
if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is required for Phase 6 database integration tests.')
}

const db = getPrismaClient()
const runId = randomUUID()
const marker = `phase6-integration:${runId}`
const today = new Date().toISOString().slice(0, 10)
const timestamp = new Date().toISOString()
const invoiceGst = `P6-${runId}-GST`
const invoiceNonGst = `P6-${runId}-NON-GST`
const passed = []
const expenseIds = []
const purchaseIds = []
const transactionIds = new Set()
let vendorId
let server
let baseUrl

console.info(`Phase 6 isolated integration marker: ${marker}`)
try {
  await db.$queryRaw`SELECT 1`
} catch (error) {
  console.error('Database preflight failed before any integration records were created.')
  console.error(error instanceof Error ? error.message : 'Unknown database connection error')
  await db.$disconnect()
  process.exit(1)
}

function pass(label) {
  passed.push(label)
}

async function request(path, { method = 'GET', body, idempotencyKey } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
  return {
    status: response.status,
    data: response.status === 204 ? null : await response.json(),
  }
}

function expectStatus(result, status, label) {
  assert.equal(result.status, status, `${label}: expected HTTP ${status}, got ${result.status}; ${JSON.stringify(result.data)}`)
}

function data(result, status, label) {
  expectStatus(result, status, label)
  assert.ok(result.data?.data, `${label}: expected a data response`)
  return result.data.data
}

function expectError(result, status, code, label) {
  expectStatus(result, status, label)
  assert.equal(result.data?.error?.code, code, `${label}: unexpected API error code`)
}

function decimalAmount(value) {
  return (value ?? new Prisma.Decimal(0)).toFixed(2)
}

async function createTransaction(body, idempotencyKey = randomUUID()) {
  return { result: await request('/transactions', { method: 'POST', body, idempotencyKey }), idempotencyKey }
}

async function findExpenseMirror(expenseId) {
  const transactions = data(await request('/transactions'), 200, 'List transactions for expense mirror')
  return transactions.find((transaction) => transaction.type === 'EXPENSE' && transaction.expenseId === expenseId)
}

async function expectedDashboardFromDatabase(start, end) {
  const expenseWhere = start && end ? { expenseDate: { gte: start, lt: end } } : {}
  const purchaseWhere = start && end ? { purchaseDate: { gte: start, lt: end } } : {}
  const transactionWhere = start && end
    ? { type: 'PURCHASE_PAYMENT', transactionDate: { gte: start, lt: end } }
    : { type: 'PURCHASE_PAYMENT' }
  const purchaseDateFilter = start && end
    ? Prisma.sql`WHERE p."purchaseDate" >= ${start} AND p."purchaseDate" < ${end}`
    : Prisma.empty
  const [expenseTotals, purchaseTotals, purchasePayments, outstandingRows] = await Promise.all([
    db.expense.aggregate({ where: expenseWhere, _sum: { totalAmount: true }, _count: { _all: true } }),
    db.purchase.aggregate({ where: purchaseWhere, _sum: { totalAmount: true }, _count: { _all: true } }),
    db.transaction.aggregate({ where: transactionWhere, _sum: { amount: true }, _count: { _all: true } }),
    db.$queryRaw`
      SELECT COALESCE(SUM(GREATEST(p."totalAmount" - COALESCE(payments."amountPaid", 0), 0)), 0) AS outstanding
      FROM "Purchase" p
      LEFT JOIN (
        SELECT "purchaseId", SUM(amount) AS "amountPaid"
        FROM "Transaction"
        WHERE type = 'PURCHASE_PAYMENT'
        GROUP BY "purchaseId"
      ) payments ON payments."purchaseId" = p.id
      ${purchaseDateFilter}
    `,
  ])
  const outstandingValue = outstandingRows[0]?.outstanding
  const outstanding = outstandingValue instanceof Prisma.Decimal
    ? outstandingValue
    : new Prisma.Decimal(String(outstandingValue ?? 0))
  const expenseTotal = expenseTotals._sum.totalAmount ?? new Prisma.Decimal(0)
  const purchaseTotal = purchaseTotals._sum.totalAmount ?? new Prisma.Decimal(0)
  const paidPayments = purchasePayments._sum.amount ?? new Prisma.Decimal(0)

  return {
    totalExpenses: expenseTotal.toFixed(2),
    totalPurchases: purchaseTotal.toFixed(2),
    totalAmountPaid: expenseTotal.plus(paidPayments).toFixed(2),
    totalOutstandingPayments: outstanding.toFixed(2),
    expenseCount: expenseTotals._count._all,
    purchaseCount: purchaseTotals._count._all,
    purchasePaymentCount: purchasePayments._count._all,
  }
}

async function verifyDateRange(range, start, end) {
  const expected = await expectedDashboardFromDatabase(start, end)
  const summary = data(await request(`/dashboard/summary?range=${range}`), 200, `${range} dashboard summary`)
  assert.equal(summary.range, range)
  for (const key of ['totalExpenses', 'totalPurchases', 'totalAmountPaid', 'totalOutstandingPayments', 'expenseCount', 'purchaseCount', 'purchasePaymentCount']) {
    assert.equal(summary[key], expected[key], `${range} ${key} date filter`)
  }
}

async function cleanup() {
  if (baseUrl) {
    try {
      const transactions = data(await request('/transactions'), 200, 'List transactions during cleanup')
      const relatedTransactions = transactions.filter((transaction) =>
        transactionIds.has(transaction.id) ||
        (transaction.expenseId && expenseIds.includes(transaction.expenseId)) ||
        (transaction.purchaseId && purchaseIds.includes(transaction.purchaseId)))
      for (const transaction of relatedTransactions) {
        const result = await request(`/transactions/${transaction.id}`, { method: 'DELETE' })
        if (![204, 404].includes(result.status)) throw new Error(`API transaction cleanup failed with HTTP ${result.status}`)
      }
      for (const id of expenseIds) {
        const result = await request(`/expenses/${id}`, { method: 'DELETE' })
        if (![204, 404].includes(result.status)) throw new Error(`API expense cleanup failed with HTTP ${result.status}`)
      }
      for (const id of purchaseIds) {
        const result = await request(`/purchases/${id}`, { method: 'DELETE' })
        if (![204, 404].includes(result.status)) throw new Error(`API purchase cleanup failed with HTTP ${result.status}`)
      }
      if (vendorId) {
        const result = await request(`/vendors/${vendorId}`, { method: 'DELETE' })
        if (![204, 404].includes(result.status)) throw new Error(`API vendor cleanup failed with HTTP ${result.status}`)
      }
    } catch (error) {
      console.error('API cleanup needed a database fallback for only the generated test IDs.')
      console.error(error instanceof Error ? error.message : 'Unknown API cleanup error')
    }
  }

  await db.$transaction(async (tx) => {
    if (purchaseIds.length > 0) await tx.transaction.deleteMany({ where: { purchaseId: { in: purchaseIds } } })
    if (expenseIds.length > 0) await tx.transaction.deleteMany({ where: { expenseId: { in: expenseIds } } })
    if (transactionIds.size > 0) await tx.transaction.deleteMany({ where: { id: { in: [...transactionIds] } } })
    await tx.transaction.deleteMany({ where: { remarks: { startsWith: marker } } })
    if (expenseIds.length > 0) await tx.expense.deleteMany({ where: { id: { in: expenseIds } } })
    await tx.expense.deleteMany({ where: { notes: { startsWith: marker } } })
    if (purchaseIds.length > 0) await tx.purchase.deleteMany({ where: { id: { in: purchaseIds } } })
    await tx.purchase.deleteMany({ where: { notes: { startsWith: marker } } })
    if (vendorId) await tx.vendor.deleteMany({ where: { id: vendorId } })
    await tx.vendor.deleteMany({ where: { address: { startsWith: marker } } })
  })
  const remaining = await Promise.all([
    db.vendor.count({ where: { address: { startsWith: marker } } }),
    db.expense.count({ where: { notes: { startsWith: marker } } }),
    db.purchase.count({ where: { notes: { startsWith: marker } } }),
    db.transaction.count({ where: { remarks: { startsWith: marker } } }),
  ])
  assert.deepEqual(remaining, [0, 0, 0, 0], 'All records owned by this integration run must be cleaned up')
  if (server) await new Promise((resolve) => server.close(resolve))
}

try {
  const preexisting = await Promise.all([
    db.vendor.count({ where: { address: { startsWith: marker } } }),
    db.expense.count({ where: { notes: { startsWith: marker } } }),
    db.purchase.count({ where: { notes: { startsWith: marker } } }),
    db.transaction.count({ where: { remarks: { startsWith: marker } } }),
  ])
  assert.deepEqual(preexisting, [0, 0, 0, 0], 'Generated integration marker must be unused before test writes')

  await new Promise((resolve, reject) => {
    server = createApp().listen(0, '127.0.0.1', resolve)
    server.once('error', reject)
  })
  baseUrl = `http://127.0.0.1:${server.address().port}/api`
  const health = await request('/health')
  expectStatus(health, 200, 'Health check')
  assert.equal(health.data?.status, 'ok')
  assert.equal(health.data?.service, 'expense-management-api')
  pass('health endpoint responds with the expected service status')

  const vendorBody = {
    name: `P6 Integration ${runId}`,
    phone: `+1-555-${runId.slice(0, 8)}`,
    registrationStatus: 'REGISTERED',
    address: `${marker}; temporary integration vendor`,
  }
  const vendor = data(await request('/vendors', { method: 'POST', body: vendorBody }), 201, 'Create vendor')
  vendorId = vendor.id
  assert.equal(data(await request(`/vendors/${vendorId}`), 200, 'Get vendor').id, vendorId)
  assert.ok(data(await request('/vendors'), 200, 'List vendors').some((item) => item.id === vendorId))
  const updatedVendor = data(await request(`/vendors/${vendorId}`, { method: 'PUT', body: { name: `${vendorBody.name} updated` } }), 200, 'Update vendor')
  assert.equal(updatedVendor.name, `${vendorBody.name} updated`)
  pass('vendor create, list, get, and update')

  const expenseGstBody = {
    expenseDate: today,
    description: `${marker} GST expense`,
    category: 'Rent',
    amount: '10.05',
    paymentMode: 'CASH',
    gstApplicable: true,
    gstRate: '18.00',
    billReference: `${runId}-EXP-GST`,
    notes: marker,
  }
  const expenseGst = data(await request('/expenses', { method: 'POST', body: expenseGstBody }), 201, 'Create GST expense')
  expenseIds.push(expenseGst.id)
  assert.equal(expenseGst.gstAmount, '1.81')
  assert.equal(expenseGst.totalAmount, '11.86')
  assert.equal(data(await request(`/expenses/${expenseGst.id}`), 200, 'Get GST expense').id, expenseGst.id)
  assert.ok(data(await request('/expenses'), 200, 'List expenses').some((item) => item.id === expenseGst.id))
  let mirror = await findExpenseMirror(expenseGst.id)
  assert.ok(mirror)
  assert.equal(mirror.amount, expenseGst.totalAmount)
  assert.equal(mirror.paymentMode, expenseGst.paymentMode)

  const updatedExpenseBody = { ...expenseGstBody, amount: '100.05', description: `${marker} updated GST expense` }
  const updatedExpense = data(await request(`/expenses/${expenseGst.id}`, { method: 'PUT', body: updatedExpenseBody }), 200, 'Update GST expense')
  assert.equal(updatedExpense.gstAmount, '18.01')
  assert.equal(updatedExpense.totalAmount, '118.06')
  mirror = await findExpenseMirror(expenseGst.id)
  assert.equal(mirror?.amount, updatedExpense.totalAmount)
  assert.equal(mirror?.description, updatedExpense.description)

  const duplicateExpenseTransaction = await createTransaction({
    type: 'EXPENSE',
    expenseId: expenseGst.id,
    transactionDate: `${updatedExpense.expenseDate}T00:00:00.000Z`,
    description: updatedExpense.description,
    amount: updatedExpense.totalAmount,
    paymentMode: updatedExpense.paymentMode,
    reference: updatedExpense.billReference,
    remarks: updatedExpense.notes,
  })
  expectError(duplicateExpenseTransaction.result, 409, 'EXPENSE_TRANSACTION_EXISTS', 'Reject a second expense mirror')

  const expenseNonGst = data(await request('/expenses', {
    method: 'POST',
    body: { ...expenseGstBody, description: `${marker} non-GST expense`, amount: '25.49', paymentMode: 'UPI', gstApplicable: false, gstRate: '0.00', billReference: `${runId}-EXP-NO-GST` },
  }), 201, 'Create non-GST expense')
  expenseIds.push(expenseNonGst.id)
  assert.equal(expenseNonGst.gstAmount, '0.00')
  assert.equal(expenseNonGst.totalAmount, '25.49')

  // The API creates expense mirrors atomically. A direct, owned fixture is needed to exercise
  // the supported POST /transactions EXPENSE route for a canonical expense without a mirror.
  const unlinkedExpense = await db.expense.create({
    data: {
      description: `${marker} unlinked expense fixture`,
      category: 'Miscellaneous',
      expenseDate: new Date(`${today}T00:00:00.000Z`),
      taxMode: 'NON_GST',
      paymentMode: 'CASH',
      baseAmount: new Prisma.Decimal('42.00'),
      gstRate: new Prisma.Decimal('0.00'),
      gstAmount: new Prisma.Decimal('0.00'),
      totalAmount: new Prisma.Decimal('42.00'),
      billReference: `${runId}-EXP-UNLINKED`,
      notes: marker,
    },
  })
  expenseIds.push(unlinkedExpense.id)
  const expenseTransactionBody = {
    type: 'EXPENSE',
    expenseId: unlinkedExpense.id,
    transactionDate: `${today}T00:00:00.000Z`,
    description: unlinkedExpense.description,
    amount: '42.00',
    paymentMode: 'CASH',
    reference: unlinkedExpense.billReference,
    remarks: marker,
  }
  const expenseTransaction = data((await createTransaction(expenseTransactionBody)).result, 201, 'Create expense transaction for an owned unlinked fixture')
  transactionIds.add(expenseTransaction.id)
  assert.equal(data(await request(`/transactions/${expenseTransaction.id}`), 200, 'Get expense transaction').expenseId, unlinkedExpense.id)
  assert.ok(data(await request('/transactions'), 200, 'List expense transactions').some((item) => item.id === expenseTransaction.id))
  const updatedExpenseTransaction = data(await request(`/transactions/${expenseTransaction.id}`, {
    method: 'PUT',
    body: { transactionDate: timestamp, description: `${marker} updated unlinked expense`, amount: '42.00', paymentMode: 'UPI', reference: `${runId}-EXP-UNLINKED-UPDATED`, remarks: `${marker}; updated` },
  }), 200, 'Update expense transaction')
  assert.equal(updatedExpenseTransaction.paymentMode, 'UPI')
  assert.equal(data(await request(`/expenses/${unlinkedExpense.id}`), 200, 'Verify expense transaction update synchronized its expense').description, updatedExpenseTransaction.description)
  expectStatus(await request(`/transactions/${expenseTransaction.id}`, { method: 'DELETE' }), 204, 'Delete expense transaction with parent')
  expenseIds.splice(expenseIds.indexOf(unlinkedExpense.id), 1)
  expectError(await request(`/expenses/${unlinkedExpense.id}`), 404, 'EXPENSE_NOT_FOUND', 'Verify expense transaction delete removed its parent')
  pass('expense CRUD, GST/non-GST calculation, and mirror consistency')

  const purchaseGstBody = {
    purchaseDate: today,
    vendorId,
    invoiceNumber: invoiceGst,
    category: 'Equipment',
    taxableAmount: '100.01',
    gstApplicable: true,
    gstRate: '18.00',
    notes: marker,
  }
  const purchaseGst = data(await request('/purchases', { method: 'POST', body: purchaseGstBody }), 201, 'Create GST purchase')
  purchaseIds.push(purchaseGst.id)
  assert.equal(purchaseGst.gstAmount, '18.00')
  assert.equal(purchaseGst.invoiceTotal, '118.01')
  assert.equal(purchaseGst.amountPaid, '0.00')
  assert.equal(purchaseGst.balanceDue, '118.01')
  assert.equal(purchaseGst.paymentStatus, 'UNPAID')
  assert.equal(data(await request(`/purchases/${purchaseGst.id}`), 200, 'Get GST purchase').vendorId, vendorId)
  assert.ok(data(await request('/purchases'), 200, 'List purchases').some((item) => item.id === purchaseGst.id))

  const updatedPurchase = data(await request(`/purchases/${purchaseGst.id}`, {
    method: 'PUT',
    body: { ...purchaseGstBody, category: 'Updated equipment category' },
  }), 200, 'Update purchase')
  assert.equal(updatedPurchase.invoiceTotal, '118.01')
  assert.equal(updatedPurchase.vendorId, vendorId)

  const nonGstPurchase = data(await request('/purchases', {
    method: 'POST',
    body: { ...purchaseGstBody, invoiceNumber: invoiceNonGst, category: 'Office supplies', taxableAmount: '50.00', gstApplicable: false, gstRate: '0.00' },
  }), 201, 'Create non-GST purchase')
  purchaseIds.push(nonGstPurchase.id)
  assert.equal(nonGstPurchase.gstAmount, '0.00')
  assert.equal(nonGstPurchase.invoiceTotal, '50.00')

  const duplicateInvoice = await request('/purchases', {
    method: 'POST',
    body: { ...purchaseGstBody, category: 'Duplicate invoice attempt' },
  })
  expectError(duplicateInvoice, 409, 'DUPLICATE_VALUE', 'Reject duplicate vendor invoice')
  expectError(await request(`/vendors/${vendorId}`, { method: 'DELETE' }), 409, 'VENDOR_HAS_PURCHASES', 'Restrict vendor deletion')
  pass('purchase GST/non-GST calculations, CRUD, invoice uniqueness, and vendor relationship')

  const incomeBody = {
    type: 'INCOME',
    transactionDate: timestamp,
    description: `${marker} income`,
    amount: '40.00',
    paymentMode: 'UPI',
    reference: `${runId}-INCOME`,
    remarks: marker,
  }
  const incomeKey = randomUUID()
  const incomeCreated = await createTransaction(incomeBody, incomeKey)
  const income = data(incomeCreated.result, 201, 'Create income transaction')
  transactionIds.add(income.id)
  const replay = data(await request('/transactions', { method: 'POST', body: incomeBody, idempotencyKey: incomeKey }), 200, 'Replay income idempotency key')
  assert.equal(replay.id, income.id)
  expectError(await request('/transactions', { method: 'POST', body: { ...incomeBody, amount: '41.00' }, idempotencyKey: incomeKey }), 409, 'IDEMPOTENCY_KEY_REUSED', 'Reject reused transaction key with different content')
  assert.equal(data(await request(`/transactions/${income.id}`), 200, 'Get income transaction').id, income.id)
  assert.ok(data(await request('/transactions'), 200, 'List transactions').some((item) => item.id === income.id))
  const updatedIncome = data(await request(`/transactions/${income.id}`, {
    method: 'PUT',
    body: { transactionDate: timestamp, description: `${marker} updated income`, amount: '45.00', paymentMode: 'CARD', reference: `${runId}-INCOME-UPDATED`, remarks: marker },
  }), 200, 'Update income transaction')
  assert.equal(updatedIncome.amount, '45.00')
  expectError(await request('/transactions', {
    method: 'POST',
    body: { ...incomeBody, purchaseId: randomUUID() },
    idempotencyKey: randomUUID(),
  }), 400, 'VALIDATION_ERROR', 'Reject an invalid income reference')
  expectError((await createTransaction({ ...incomeBody, type: 'PURCHASE_PAYMENT', purchaseId: randomUUID() })).result, 404, 'PURCHASE_NOT_FOUND', 'Reject missing purchase reference')
  expectError((await createTransaction({ ...incomeBody, type: 'EXPENSE', expenseId: randomUUID() })).result, 404, 'EXPENSE_NOT_FOUND', 'Reject missing expense reference')
  pass('income transaction CRUD, unlinked income, idempotency, and invalid references')

  const partialBody = {
    type: 'PURCHASE_PAYMENT',
    purchaseId: purchaseGst.id,
    transactionDate: timestamp,
    description: `${marker} first payment`,
    amount: '25.00',
    paymentMode: 'BANK_TRANSFER',
    reference: `${runId}-PAY-1`,
    remarks: marker,
  }
  const partialKey = randomUUID()
  const firstPayment = data(await request('/transactions', { method: 'POST', body: partialBody, idempotencyKey: partialKey }), 201, 'Create partial purchase payment')
  transactionIds.add(firstPayment.id)
  const duplicatePaymentReplay = data(await request('/transactions', { method: 'POST', body: partialBody, idempotencyKey: partialKey }), 200, 'Replay purchase payment idempotency key')
  assert.equal(duplicatePaymentReplay.id, firstPayment.id)
  let purchase = data(await request(`/purchases/${purchaseGst.id}`), 200, 'Read partially paid purchase')
  assert.equal(purchase.amountPaid, '25.00')
  assert.equal(purchase.balanceDue, '93.01')
  assert.equal(purchase.paymentStatus, 'PARTIAL')
  expectError(await request(`/purchases/${purchaseGst.id}`, { method: 'DELETE' }), 409, 'PURCHASE_HAS_PAYMENTS', 'Restrict purchase deletion with payment history')

  const updatedPayment = data(await request(`/transactions/${firstPayment.id}`, {
    method: 'PUT',
    body: { transactionDate: timestamp, description: `${marker} updated first payment`, amount: '30.00', paymentMode: 'UPI', reference: `${runId}-PAY-1-UPDATED`, remarks: marker },
  }), 200, 'Update purchase payment')
  assert.equal(updatedPayment.amount, '30.00')
  purchase = data(await request(`/purchases/${purchaseGst.id}`), 200, 'Read updated purchase balance')
  assert.equal(purchase.amountPaid, '30.00')
  assert.equal(purchase.balanceDue, '88.01')
  assert.equal(purchase.paymentStatus, 'PARTIAL')

  expectError(await request(`/purchases/${purchaseGst.id}`, {
    method: 'PUT',
    body: { ...purchaseGstBody, taxableAmount: '20.00', gstApplicable: false, gstRate: '0.00' },
  }), 409, 'PURCHASE_TOTAL_BELOW_PAID', 'Reject invoice total below its existing payment sum')
  purchase = data(await request(`/purchases/${purchaseGst.id}`), 200, 'Confirm rejected lower invoice total left purchase intact')
  assert.equal(purchase.invoiceTotal, '118.01')
  assert.equal(purchase.amountPaid, '30.00')

  const overpaymentBody = { ...partialBody, description: `${marker} overpayment attempt`, amount: '88.02', reference: `${runId}-PAY-OVER` }
  expectError(await request('/transactions', { method: 'POST', body: overpaymentBody, idempotencyKey: randomUUID() }), 409, 'PURCHASE_OVERPAYMENT', 'Reject purchase overpayment')
  expectError(await request(`/transactions/${firstPayment.id}`, {
    method: 'PUT',
    body: { transactionDate: timestamp, description: `${marker} overpayment update`, amount: '118.02', paymentMode: 'BANK_TRANSFER', reference: `${runId}-PAY-OVER-UPDATE`, remarks: marker },
  }), 409, 'PURCHASE_OVERPAYMENT', 'Reject purchase payment update over balance')
  purchase = data(await request(`/purchases/${purchaseGst.id}`), 200, 'Confirm rejected overpayment left balance unchanged')
  assert.equal(purchase.amountPaid, '30.00')

  const finalPaymentBody = { ...partialBody, description: `${marker} final payment`, amount: '88.01', reference: `${runId}-PAY-2` }
  const finalPayment = data(await request('/transactions', { method: 'POST', body: finalPaymentBody, idempotencyKey: randomUUID() }), 201, 'Create completing purchase payment')
  transactionIds.add(finalPayment.id)
  purchase = data(await request(`/purchases/${purchaseGst.id}`), 200, 'Read fully paid purchase')
  assert.equal(purchase.amountPaid, '118.01')
  assert.equal(purchase.balanceDue, '0.00')
  assert.equal(purchase.paymentStatus, 'PAID')

  const changedFinalPayment = data(await request(`/transactions/${finalPayment.id}`, {
    method: 'PUT',
    body: { transactionDate: timestamp, description: `${marker} adjusted final payment`, amount: '80.00', paymentMode: 'CASH', reference: `${runId}-PAY-2-UPDATED`, remarks: marker },
  }), 200, 'Update completing payment')
  assert.equal(changedFinalPayment.amount, '80.00')
  purchase = data(await request(`/purchases/${purchaseGst.id}`), 200, 'Read purchase after payment update')
  assert.equal(purchase.amountPaid, '110.00')
  assert.equal(purchase.balanceDue, '8.01')
  assert.equal(purchase.paymentStatus, 'PARTIAL')

  data(await request(`/transactions/${finalPayment.id}`, {
    method: 'PUT',
    body: { transactionDate: timestamp, description: `${marker} restored final payment`, amount: '88.01', paymentMode: 'BANK_TRANSFER', reference: `${runId}-PAY-2-RESTORED`, remarks: marker },
  }), 200, 'Restore completing payment')
  purchase = data(await request(`/purchases/${purchaseGst.id}`), 200, 'Read restored paid purchase')
  assert.equal(purchase.paymentStatus, 'PAID')
  expectStatus(await request(`/transactions/${finalPayment.id}`, { method: 'DELETE' }), 204, 'Delete purchase payment')
  purchase = data(await request(`/purchases/${purchaseGst.id}`), 200, 'Read purchase after payment deletion')
  assert.equal(purchase.amountPaid, '30.00')
  assert.equal(purchase.balanceDue, '88.01')
  assert.equal(purchase.paymentStatus, 'PARTIAL')

  data(await request(`/transactions/${firstPayment.id}`, {
    method: 'PUT',
    body: { transactionDate: timestamp, description: `${marker} full payment`, amount: '118.01', paymentMode: 'BANK_TRANSFER', reference: `${runId}-PAY-FULL`, remarks: marker },
  }), 200, 'Update payment to full balance')
  purchase = data(await request(`/purchases/${purchaseGst.id}`), 200, 'Read purchase after full payment update')
  assert.equal(purchase.paymentStatus, 'PAID')
  expectStatus(await request(`/transactions/${firstPayment.id}`, { method: 'DELETE' }), 204, 'Delete final purchase payment')
  purchase = data(await request(`/purchases/${purchaseGst.id}`), 200, 'Read unpaid purchase after payment deletion')
  assert.equal(purchase.amountPaid, '0.00')
  assert.equal(purchase.balanceDue, '118.01')
  assert.equal(purchase.paymentStatus, 'UNPAID')
  pass('purchase payment create/update/delete, idempotency, Paid/Partial/Unpaid transitions, balance, and overpayment protection')

  const expenseMirror = await findExpenseMirror(expenseGst.id)
  assert.ok(expenseMirror)
  expectStatus(await request(`/expenses/${expenseGst.id}`, { method: 'DELETE' }), 204, 'Delete expense and mirror')
  expenseIds.splice(expenseIds.indexOf(expenseGst.id), 1)
  expectError(await request(`/transactions/${expenseMirror.id}`), 404, 'TRANSACTION_NOT_FOUND', 'Verify expense delete removed its mirror')
  pass('expense deletion removes its mirror transaction')

  const secondMirror = await findExpenseMirror(expenseNonGst.id)
  assert.ok(secondMirror)
  transactionIds.add(secondMirror.id)
  expectStatus(await request(`/transactions/${secondMirror.id}`, { method: 'DELETE' }), 204, 'Delete linked expense transaction')
  expenseIds.splice(expenseIds.indexOf(expenseNonGst.id), 1)
  expectError(await request(`/expenses/${expenseNonGst.id}`), 404, 'EXPENSE_NOT_FOUND', 'Verify expense transaction delete removed its expense')
  pass('expense transaction deletion removes its linked canonical expense atomically')

  const expected = await expectedDashboardFromDatabase()
  const summary = data(await request('/dashboard/summary?range=all_time'), 200, 'Read all-time dashboard summary')
  for (const key of ['totalExpenses', 'totalPurchases', 'totalAmountPaid', 'totalOutstandingPayments', 'expenseCount', 'purchaseCount', 'purchasePaymentCount']) {
    assert.equal(summary[key], expected[key], `Dashboard ${key} should match PostgreSQL aggregate`)
  }

  const expenseBreakdown = data(await request('/dashboard/expense-breakdown?range=all_time'), 200, 'Read expense category breakdown')
  const paymentModes = data(await request('/dashboard/payment-mode-breakdown?range=all_time'), 200, 'Read payment mode breakdown')
  const gstBreakdown = data(await request('/dashboard/purchase-gst-breakdown?range=all_time'), 200, 'Read GST purchase breakdown')

  const categoryRows = await db.expense.groupBy({ by: ['category'], _sum: { totalAmount: true }, _count: { _all: true } })
  for (const row of categoryRows) {
    const reported = expenseBreakdown.categories.find((item) => item.category === row.category)
    assert.ok(reported, `Dashboard should include expense category ${row.category}`)
    assert.equal(reported.amount, decimalAmount(row._sum.totalAmount), `${row.category} amount`)
    assert.equal(reported.count, row._count._all, `${row.category} count`)
  }

  const paymentModeRows = await db.expense.groupBy({ by: ['paymentMode'], _sum: { totalAmount: true }, _count: { _all: true } })
  const paymentModeMap = new Map(paymentModeRows.map((row) => [row.paymentMode, row]))
  for (const reported of paymentModes.modes) {
    const row = paymentModeMap.get(reported.mode)
    assert.equal(reported.amount, decimalAmount(row?._sum.totalAmount), `${reported.mode} amount`)
    assert.equal(reported.count, row?._count._all ?? 0, `${reported.mode} count`)
  }
  const modeAmount = (mode) => paymentModeMap.get(mode)?._sum.totalAmount ?? new Prisma.Decimal(0)
  assert.equal(paymentModes.cashTotal, decimalAmount(modeAmount('CASH')))
  assert.equal(paymentModes.onlineTotal, decimalAmount(modeAmount('UPI').plus(modeAmount('BANK_TRANSFER')).plus(modeAmount('CARD'))))
  assert.equal(paymentModes.otherTotal, decimalAmount(modeAmount('CHEQUE').plus(modeAmount('OTHER'))))

  const taxRows = await db.purchase.groupBy({ by: ['taxMode'], _sum: { totalAmount: true }, _count: { _all: true } })
  const taxModeMap = new Map(taxRows.map((row) => [row.taxMode, row]))
  assert.equal(gstBreakdown.gst.invoiceValue, decimalAmount(taxModeMap.get('GST')?._sum.totalAmount))
  assert.equal(gstBreakdown.gst.count, taxModeMap.get('GST')?._count._all ?? 0)
  assert.equal(gstBreakdown.nonGst.invoiceValue, decimalAmount(taxModeMap.get('NON_GST')?._sum.totalAmount))
  assert.equal(gstBreakdown.nonGst.count, taxModeMap.get('NON_GST')?._count._all ?? 0)
  assert.equal(expenseBreakdown.totalAmount, summary.totalExpenses)
  assert.equal(paymentModes.totalAmount, summary.totalExpenses)
  assert.equal(gstBreakdown.total.invoiceValue, summary.totalPurchases)
  assert.equal(gstBreakdown.total.count, summary.purchaseCount)

  expectStatus(await request(`/transactions/${income.id}`, { method: 'DELETE' }), 204, 'Delete income transaction')
  expectError(await request(`/transactions/${income.id}`), 404, 'TRANSACTION_NOT_FOUND', 'Verify income transaction deletion')

  const current = new Date()
  await verifyDateRange('this_month', new Date(Date.UTC(current.getUTCFullYear(), current.getUTCMonth(), 1)), new Date(Date.UTC(current.getUTCFullYear(), current.getUTCMonth() + 1, 1)))
  await verifyDateRange('this_year', new Date(Date.UTC(current.getUTCFullYear(), 0, 1)), new Date(Date.UTC(current.getUTCFullYear() + 1, 0, 1)))
  pass('dashboard metrics match PostgreSQL, do not double-count expense mirrors, and apply all date ranges')

  expectStatus(await request(`/purchases/${purchaseGst.id}`, { method: 'DELETE' }), 204, 'Delete unpaid purchase after removing payments')
  purchaseIds.splice(purchaseIds.indexOf(purchaseGst.id), 1)
  expectStatus(await request(`/purchases/${nonGstPurchase.id}`, { method: 'DELETE' }), 204, 'Delete non-GST purchase')
  purchaseIds.splice(purchaseIds.indexOf(nonGstPurchase.id), 1)
  expectStatus(await request(`/vendors/${vendorId}`, { method: 'DELETE' }), 204, 'Delete vendor after purchases')
  vendorId = undefined
  expectError(await request(`/vendors/${vendor.id}`), 404, 'VENDOR_NOT_FOUND', 'Verify vendor deletion')
  pass('purchase and vendor deletion after dependent records are removed')
} finally {
  try {
    await cleanup()
  } finally {
    if (server?.listening) await new Promise((resolve) => server.close(resolve))
    await db.$disconnect()
  }
}

console.log(JSON.stringify({
  result: 'Live Phase 6 database integration checks passed.',
  testRecordMarker: marker,
  passed,
  testRecordsCleaned: true,
}, null, 2))
