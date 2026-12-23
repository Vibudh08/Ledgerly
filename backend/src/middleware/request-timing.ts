import { performance } from 'node:perf_hooks'
import type { RequestHandler } from 'express'

const slowRequestThresholdMs = 1_000

export const requestTiming: RequestHandler = (request, response, next) => {
  const startedAt = performance.now()

  response.once('finish', () => {
    const durationMs = Math.round(performance.now() - startedAt)
    if (durationMs >= slowRequestThresholdMs || response.statusCode >= 500) {
      console.warn(`[api] ${request.method} ${request.path} ${response.statusCode} ${durationMs}ms`)
    }
  })

  next()
}
