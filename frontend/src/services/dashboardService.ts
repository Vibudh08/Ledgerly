import { getApiData } from './api'
import { parseApiData } from './parseApiData'
import {
  dashboardExpenseBreakdownSchema,
  dashboardPaymentModeSchema,
  dashboardPurchaseGstSchema,
  dashboardSummarySchema,
  type DashboardExpenseBreakdown,
  type DashboardPaymentModeBreakdown,
  type DashboardPurchaseGstBreakdown,
  type DashboardRange,
  type DashboardSummary,
} from './dashboardSchemas'

export const dashboardService = {
  async summary(range: DashboardRange): Promise<DashboardSummary> {
    return parseApiData(await getApiData('/dashboard/summary', { range }), dashboardSummarySchema)
  },

  async expenseBreakdown(range: DashboardRange): Promise<DashboardExpenseBreakdown> {
    return parseApiData(await getApiData('/dashboard/expense-breakdown', { range }), dashboardExpenseBreakdownSchema)
  },

  async paymentModeBreakdown(range: DashboardRange): Promise<DashboardPaymentModeBreakdown> {
    return parseApiData(await getApiData('/dashboard/payment-mode-breakdown', { range }), dashboardPaymentModeSchema)
  },

  async purchaseGstBreakdown(range: DashboardRange): Promise<DashboardPurchaseGstBreakdown> {
    return parseApiData(await getApiData('/dashboard/purchase-gst-breakdown', { range }), dashboardPurchaseGstSchema)
  },
}
