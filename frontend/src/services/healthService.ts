import { z } from 'zod'
import { getApiData } from './api'

const healthResponseSchema = z.object({
  status: z.literal('ok'),
  service: z.literal('expense-management-api'),
  timestamp: z.iso.datetime(),
  uptimeSeconds: z.number().int().nonnegative(),
})

export type HealthResponse = z.infer<typeof healthResponseSchema>

export async function getHealth(): Promise<HealthResponse> {
  return healthResponseSchema.parse(await getApiData('/health'))
}
