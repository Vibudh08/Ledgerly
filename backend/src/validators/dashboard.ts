import { z } from 'zod'

export const dashboardRangeSchema = z.enum(['all_time', 'this_month', 'this_year']).default('all_time')

export type DashboardRange = z.infer<typeof dashboardRangeSchema>
