import { Router } from 'express'
import * as controller from '../controllers/dashboard-controller.js'

export const dashboardRoutes = Router()

dashboardRoutes.get('/dashboard/summary', controller.summary)
dashboardRoutes.get('/dashboard/expense-breakdown', controller.expenseBreakdown)
dashboardRoutes.get('/dashboard/payment-mode-breakdown', controller.paymentModeBreakdown)
dashboardRoutes.get('/dashboard/purchase-gst-breakdown', controller.purchaseGstBreakdown)
