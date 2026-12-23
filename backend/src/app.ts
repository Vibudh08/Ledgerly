import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { env } from './config/env.js'
import { errorHandler } from './middleware/error-handler.js'
import { notFoundHandler } from './middleware/not-found-handler.js'
import { requestTiming } from './middleware/request-timing.js'
import { healthRoutes } from './routes/health-routes.js'
import { expenseRoutes } from './routes/expense-routes.js'
import { purchaseRoutes } from './routes/purchase-routes.js'
import { transactionRoutes } from './routes/transaction-routes.js'
import { vendorRoutes } from './routes/vendor-routes.js'
import { dashboardRoutes } from './routes/dashboard-routes.js'

export function createApp() {
  const app = express()

  app.disable('x-powered-by')
  app.use(helmet())
  app.use(cors({ origin: env.FRONTEND_ORIGIN }))
  app.use(express.json({ limit: '1mb' }))
  app.use(requestTiming)
  app.use('/api', healthRoutes)
  app.use('/api', vendorRoutes)
  app.use('/api', expenseRoutes)
  app.use('/api', purchaseRoutes)
  app.use('/api', transactionRoutes)
  app.use('/api', dashboardRoutes)
  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}
