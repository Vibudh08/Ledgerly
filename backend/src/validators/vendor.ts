import { z } from 'zod'

const registrationStatusSchema = z.enum(['REGISTERED', 'UNREGISTERED', 'COMPOSITION', 'UNKNOWN'])

const gstinSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, 'Enter a valid 15-character GSTIN.')

export const createVendorSchema = z.object({
  name: z.string().trim().min(1).max(160),
  phone: z.string().trim().min(1).max(30).refine((value) => /\d/.test(value), 'Enter a phone number containing at least one digit.'),
  gstin: gstinSchema.nullable().optional(),
  registrationStatus: registrationStatusSchema,
  address: z.string().trim().min(1).max(2_000),
  email: z.email().max(254).nullable().optional(),
})

export const updateVendorSchema = createVendorSchema.partial()
