const decimalPattern = /^(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/

function toCents(value: string): bigint | null {
  if (!decimalPattern.test(value)) return null
  const [whole, fractional = ''] = value.split('.')
  return BigInt(whole) * 100n + BigInt(fractional.padEnd(2, '0'))
}

function fromCents(value: bigint): string {
  const whole = value / 100n
  const cents = (value % 100n).toString().padStart(2, '0')
  return `${whole}.${cents}`
}

export function estimateTax(baseAmount: string, gstApplicable: boolean, gstRate: string): { gstAmount: string; totalAmount: string } {
  const baseCents = toCents(baseAmount)
  const rateCents = toCents(gstRate)
  if (baseCents === null || rateCents === null || !gstApplicable) {
    return { gstAmount: '0.00', totalAmount: baseCents === null ? '0.00' : fromCents(baseCents) }
  }

  const taxCents = (baseCents * rateCents + 5_000n) / 10_000n
  return { gstAmount: fromCents(taxCents), totalAmount: fromCents(baseCents + taxCents) }
}

export function formatCurrency(value: string): string {
  const cents = toCents(value)
  if (cents === null) return '—'
  const whole = cents / 100n
  const fraction = (cents % 100n).toString().padStart(2, '0')
  return `₹${new Intl.NumberFormat('en-IN').format(whole)}.${fraction}`
}

export function toUtcTimestamp(date: string): string {
  return new Date(`${date}T00:00:00.000Z`).toISOString()
}

export function getTodayDate(): string {
  const now = new Date()
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 10)
}
