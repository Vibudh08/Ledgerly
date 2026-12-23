import { Router } from 'express'
import { getHealthController } from '../controllers/health-controller.js'

export const healthRoutes = Router()

healthRoutes.get('/health', getHealthController)
