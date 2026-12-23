import { Prisma } from '../generated/prisma/client.js'
import { getPrismaClient } from '../config/prisma.js'
import { HttpError } from '../types/http-error.js'
import type { z } from 'zod'
import { createPurchaseSchema, updatePurchaseSchema } from '../validators/purchase.js'
import { calculateTax, decimal, getPaymentStatus } from './money.js'
import { toPurchaseResponse, type PurchaseWithPayments } from './response-mappers.js'

export type CreatePurchaseInput = z.infer<typeof createPurchaseSchema>
export type UpdatePurchaseInput = z.infer<typeof updatePurchaseSchema>

const purchaseInclude = { transactions: { select: { amount: true } } } as const

function purchaseData(input: CreatePurchaseInput | UpdatePurchaseInput, amountPaid: Prisma.Decimal) {
  const tax = calculateTax(input.taxableAmount, input.gstApplicable, input.gstRate)
  return {
    vendorId: input.vendorId,
    invoiceNumber: input.invoiceNumber,
    category: input.category,
    purchaseDate: new Date(`${input.purchaseDate}T00:00:00.000Z`),
    taxMode: tax.taxMode,
    gstRate: tax.gstRate,
    baseAmount: decimal(input.taxableAmount),
    gstAmount: tax.gstAmount,
    totalAmount: tax.totalAmount,
    paymentStatus: getPaymentStatus(tax.totalAmount, amountPaid),
    notes: input.notes ?? null,
  }
}

async function amountPaidFor(transaction: Prisma.TransactionClient, purchaseId: string) {
  const result = await transaction.transaction.aggregate({
    where: { purchaseId, type: 'PURCHASE_PAYMENT' },
    _sum: { amount: true },
  })
  return result._sum.amount ?? new Prisma.Decimal(0)
}

export async function listPurchases() {
  const purchases = await getPrismaClient().purchase.findMany({
    include: purchaseInclude,
    orderBy: [{ purchaseDate: 'desc' }, { createdAt: 'desc' }],
  })
  return purchases.map((purchase) => toPurchaseResponse(purchase as PurchaseWithPayments))
}

export async function getPurchase(id: string) {
  const purchase = await getPrismaClient().purchase.findUnique({ where: { id }, include: purchaseInclude })
  if (!purchase) throw new HttpError(404, 'PURCHASE_NOT_FOUND', 'Purchase was not found.')
  return toPurchaseResponse(purchase as PurchaseWithPayments)
}

export async function createPurchase(input: CreatePurchaseInput) {
  const db = getPrismaClient()
  const vendor = await db.vendor.findUnique({ where: { id: input.vendorId }, select: { id: true } })
  if (!vendor) throw new HttpError(404, 'VENDOR_NOT_FOUND', 'Vendor was not found.')
  const purchase = await db.purchase.create({
    data: purchaseData(input, new Prisma.Decimal(0)),
    include: purchaseInclude,
  })
  return toPurchaseResponse(purchase as PurchaseWithPayments)
}

export async function updatePurchase(id: string, input: UpdatePurchaseInput) {
  const db = getPrismaClient()
  const purchase = await db.$transaction(async (transaction) => {
    const existing = await transaction.purchase.findUnique({ where: { id }, select: { id: true } })
    if (!existing) throw new HttpError(404, 'PURCHASE_NOT_FOUND', 'Purchase was not found.')
    const vendor = await transaction.vendor.findUnique({ where: { id: input.vendorId }, select: { id: true } })
    if (!vendor) throw new HttpError(404, 'VENDOR_NOT_FOUND', 'Vendor was not found.')

    const amountPaid = await amountPaidFor(transaction, id)
    const data = purchaseData(input, amountPaid)
    if (amountPaid.greaterThan(data.totalAmount)) {
      throw new HttpError(409, 'PURCHASE_TOTAL_BELOW_PAID', 'Invoice total cannot be less than payments already recorded.')
    }

    await transaction.purchase.update({ where: { id }, data })
    return transaction.purchase.findUniqueOrThrow({ where: { id }, include: purchaseInclude })
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
  return toPurchaseResponse(purchase as PurchaseWithPayments)
}

export async function deletePurchase(id: string): Promise<void> {
  const db = getPrismaClient()
  await db.$transaction(async (transaction) => {
    const existing = await transaction.purchase.findUnique({ where: { id }, select: { id: true } })
    if (!existing) throw new HttpError(404, 'PURCHASE_NOT_FOUND', 'Purchase was not found.')
    const paymentCount = await transaction.transaction.count({ where: { purchaseId: id, type: 'PURCHASE_PAYMENT' } })
    if (paymentCount > 0) {
      throw new HttpError(409, 'PURCHASE_HAS_PAYMENTS', 'Purchase cannot be deleted while payment history exists.')
    }
    await transaction.purchase.delete({ where: { id } })
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
}
