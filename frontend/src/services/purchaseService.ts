import { z } from 'zod'
import { api, getApiData, invalidateApiReads } from './api'
import { parseApiData } from './parseApiData'
import { notifyDashboardDataChanged } from './dashboardRefresh'
import { purchaseSchema, type PurchaseResponse } from './resourceSchemas'
import type { PurchaseWrite } from '../types/resources'

export const purchaseService = {
  async list(): Promise<PurchaseResponse[]> {
    return parseApiData(await getApiData('/purchases'), z.array(purchaseSchema))
  },
  async get(id: string): Promise<PurchaseResponse> {
    return parseApiData(await getApiData(`/purchases/${id}`), purchaseSchema)
  },
  async create(input: PurchaseWrite): Promise<PurchaseResponse> {
    const purchase = parseApiData((await api.post<unknown>('/purchases', input)).data, purchaseSchema)
    invalidateApiReads()
    notifyDashboardDataChanged()
    return purchase
  },
  async update(id: string, input: PurchaseWrite): Promise<PurchaseResponse> {
    const purchase = parseApiData((await api.put<unknown>(`/purchases/${id}`, input)).data, purchaseSchema)
    invalidateApiReads()
    notifyDashboardDataChanged()
    return purchase
  },
  async remove(id: string): Promise<void> {
    await api.delete(`/purchases/${id}`)
    invalidateApiReads()
    notifyDashboardDataChanged()
  },
}
