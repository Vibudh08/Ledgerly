import { z } from 'zod'
import { api, getApiData, invalidateApiReads } from './api'
import { parseApiData } from './parseApiData'
import { notifyDashboardDataChanged } from './dashboardRefresh'
import { expenseSchema, type ExpenseResponse } from './resourceSchemas'
import type { ExpenseWrite } from '../types/resources'

export const expenseService = {
  async list(): Promise<ExpenseResponse[]> {
    return parseApiData(await getApiData('/expenses'), z.array(expenseSchema))
  },
  async get(id: string): Promise<ExpenseResponse> {
    return parseApiData(await getApiData(`/expenses/${id}`), expenseSchema)
  },
  async create(input: ExpenseWrite): Promise<ExpenseResponse> {
    const expense = parseApiData((await api.post<unknown>('/expenses', input)).data, expenseSchema)
    invalidateApiReads()
    notifyDashboardDataChanged()
    return expense
  },
  async update(id: string, input: ExpenseWrite): Promise<ExpenseResponse> {
    const expense = parseApiData((await api.put<unknown>(`/expenses/${id}`, input)).data, expenseSchema)
    invalidateApiReads()
    notifyDashboardDataChanged()
    return expense
  },
  async remove(id: string): Promise<void> {
    await api.delete(`/expenses/${id}`)
    invalidateApiReads()
    notifyDashboardDataChanged()
  },
}
