import axios from 'axios'
import { z } from 'zod'

const apiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
})

export function getApiErrorMessage(error: unknown, fallback = 'The request could not be completed.'): string {
  if (!axios.isAxiosError(error)) return error instanceof Error ? error.message : fallback

  const parsed = apiErrorSchema.safeParse(error.response?.data)
  if (parsed.success) return parsed.data.error.message
  if (error.code === 'ECONNABORTED') return 'The request timed out. Refresh the record list before retrying so a completed save is not submitted twice.'
  if (!error.response) return 'The API is unavailable. Check that the backend is running and try again.'
  return fallback
}
