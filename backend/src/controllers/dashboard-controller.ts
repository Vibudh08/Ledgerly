import type { RequestHandler } from 'express'
import { dashboardRangeSchema } from '../validators/dashboard.js'
import * as dashboardService from '../services/dashboard-service.js'

function getRange(query: unknown) {
  return dashboardRangeSchema.parse((query as Record<string, unknown>).range)
}

export const summary: RequestHandler = async (request, response) => {
  response.json({ data: await dashboardService.getDashboardSummary(getRange(request.query)) })
}

export const expenseBreakdown: RequestHandler = async (request, response) => {
  response.json({ data: await dashboardService.getExpenseBreakdown(getRange(request.query)) })
}

export const paymentModeBreakdown: RequestHandler = async (request, response) => {
  response.json({ data: await dashboardService.getPaymentModeBreakdown(getRange(request.query)) })
}

export const purchaseGstBreakdown: RequestHandler = async (request, response) => {
  response.json({ data: await dashboardService.getPurchaseGstBreakdown(getRange(request.query)) })
}
