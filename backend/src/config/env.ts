import 'dotenv/config'
import { z } from 'zod'

const postgresUrl = z.url().refine((value) => value.startsWith('postgresql://') || value.startsWith('postgres://'), {
  message: 'The database URL must use a PostgreSQL URL scheme.',
})

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65_535).default(4000),
  FRONTEND_ORIGIN: z.url().default('http://localhost:5173'),
  DATABASE_URL: postgresUrl.optional(),
  DATABASE_URL_UNPOOLED: postgresUrl.optional(),
})

const parsedEnv = envSchema.safeParse(process.env)

if (!parsedEnv.success) {
  const invalidKeys = [...new Set(parsedEnv.error.issues.map((issue) => issue.path.join('.')))]
  throw new Error(`Invalid environment configuration for: ${invalidKeys.join(', ')}`)
}

export const env = parsedEnv.data
