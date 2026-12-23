import { Prisma } from '../generated/prisma/client.js'
import { HttpError } from '../types/http-error.js'

export type TaxCalculation = {
  taxMode: 'GST' | 'NON_GST'
  gstRate: Prisma.Decimal
  gstAmount: Prisma.Decimal
  totalAmount: Prisma.Decimal
}

export function decimal(value: string): Prisma.Decimal {
  return new Prisma.Decimal(value)
}

export function calculateTax(baseAmountInput: string, gstApplicable: boolean, gstRateInput?: string): TaxCalculation {
  const baseAmount = decimal(baseAmountInput)
  const gstRate = gstApplicable ? decimal(gstRateInput ?? '0') : new Prisma.Decimal(0)
  const gstAmount = gstApplicable
    ? baseAmount.mul(gstRate).div(100).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP)
    : new Prisma.Decimal(0)
  const totalAmount = baseAmount.plus(gstAmount)
  if (totalAmount.greaterThan('999999999999.99')) {
    throw new HttpError(422, 'AMOUNT_OUT_OF_RANGE', 'The calculated total exceeds the supported monetary limit.')
  }

  return {
    taxMode: gstApplicable ? 'GST' : 'NON_GST',
    gstRate,
    gstAmount,
    totalAmount,
  }
}

export function getPaymentStatus(totalAmount: Prisma.Decimal, amountPaid: Prisma.Decimal): 'PAID' | 'PARTIAL' | 'UNPAID' {
  if (amountPaid.isZero()) return 'UNPAID'
  if (amountPaid.greaterThanOrEqualTo(totalAmount)) return 'PAID'
  return 'PARTIAL'
}

export function formatAmount(value: Prisma.Decimal): string {
  return value.toFixed(2)
}

export function toDateOnly(value: Date): string {
  return value.toISOString().slice(0, 10)
}

export function fromDateOnly(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`)
}
