import { z } from 'zod'

export const recordIdParamsSchema = z.object({ id: z.uuid() })

export const dateOnlySchema = z.iso.date()
export const timestampSchema = z.iso.datetime({ offset: true })

export const decimalInputSchema = z
  .string()
  .trim()
  .regex(/^(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/, 'Enter a non-negative amount with at most two decimal places.')

export const rateInputSchema = z
  .string()
  .trim()
  .regex(/^(?:0|[1-9]\d{0,2})(?:\.\d{1,2})?$/, 'Enter a tax rate between 0 and 100.')
  .refine((value) => {
    const [whole, fraction = ''] = value.split('.')
    const integer = Number.parseInt(whole, 10)
    return integer < 100 || (integer === 100 && /^0*$/.test(fraction))
  }, 'Enter a tax rate between 0 and 100.')

export const taxInputFields = {
  gstApplicable: z.boolean(),
  gstRate: rateInputSchema.optional(),
}

export function hasNonZeroRate(rate: string | undefined): boolean {
  return rate !== undefined && !/^0+(?:\.0{1,2})?$/.test(rate)
}
