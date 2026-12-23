import { z } from 'zod'
import { dateOnlySchema, decimalInputSchema, hasNonZeroRate, taxInputFields } from './common.js'

const purchaseFields = {
  purchaseDate: dateOnlySchema,
  vendorId: z.uuid(),
  invoiceNumber: z.string().trim().min(1).max(100),
  category: z.string().trim().min(1).max(80),
  taxableAmount: decimalInputSchema.refine((value) => !/^0+(?:\.0{1,2})?$/.test(value), 'Taxable amount must be greater than zero.'),
  ...taxInputFields,
  notes: z.string().trim().max(2_000).nullable().optional(),
}

export const createPurchaseSchema = z.object(purchaseFields).superRefine((value, context) => {
  if (!value.gstApplicable && hasNonZeroRate(value.gstRate)) {
    context.addIssue({ code: 'custom', path: ['gstRate'], message: 'Non-GST purchases must use a zero GST rate.' })
  }
})

export const updatePurchaseSchema = createPurchaseSchema
