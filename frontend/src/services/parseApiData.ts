import { z } from 'zod'

export function parseApiData<T>(body: unknown, schema: z.ZodType<T>): T {
  const envelope = z.object({ data: z.unknown() }).parse(body)
  return schema.parse(envelope.data)
}
