import { healthResponseSchema } from '../validators/health-response.js'

export function getHealth() {
  return healthResponseSchema.parse({
    status: 'ok',
    service: 'expense-management-api',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
  })
}
