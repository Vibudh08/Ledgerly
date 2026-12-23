import { z } from 'zod'

export const healthResponseSchema = z.object({
  status: z.literal('ok'),
  service: z.literal('expense-management-api'),
  timestamp: z.iso.datetime(),
  uptimeSeconds: z.number().int().nonnegative(),
})
