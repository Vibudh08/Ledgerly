import type { RequestHandler } from 'express'
import { getHealth } from '../services/health-service.js'

export const getHealthController: RequestHandler = (_request, response) => {
  response.status(200).json(getHealth())
}
