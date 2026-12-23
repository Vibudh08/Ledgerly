import { z } from 'zod'
import { api } from './api'

const healthResponseSchema = z.object({
  status: z.literal('ok'),
  service: z.literal('expense-management-api'),
  timestamp: z.iso.datetime(),
  uptimeSeconds: z.number().int().nonnegative(),
})

export type HealthResponse = z.infer<typeof healthResponseSchema>

export async function getHealth(): Promise<HealthResponse> {
  const response = await api.get<unknown>('/health')
  return healthResponseSchema.parse(response.data)
}
