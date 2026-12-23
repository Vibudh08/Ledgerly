import { z } from 'zod'
import { api, getApiData, invalidateApiReads } from './api'
import { parseApiData } from './parseApiData'
import { notifyDashboardDataChanged } from './dashboardRefresh'
import { transactionSchema, type TransactionResponse } from './resourceSchemas'
import type { TransactionUpdate, TransactionWrite } from '../types/resources'

export const transactionService = {
  async list(): Promise<TransactionResponse[]> {
    return parseApiData(await getApiData('/transactions'), z.array(transactionSchema))
  },
  async get(id: string): Promise<TransactionResponse> {
    return parseApiData(await getApiData(`/transactions/${id}`), transactionSchema)
  },
  async create(input: TransactionWrite, idempotencyKey: string = crypto.randomUUID()): Promise<TransactionResponse> {
    const transaction = parseApiData((await api.post<unknown>('/transactions', input, { headers: { 'Idempotency-Key': idempotencyKey } })).data, transactionSchema)
    invalidateApiReads()
    notifyDashboardDataChanged()
    return transaction
  },
  async update(id: string, input: TransactionUpdate): Promise<TransactionResponse> {
    const transaction = parseApiData((await api.put<unknown>(`/transactions/${id}`, input)).data, transactionSchema)
    invalidateApiReads()
    notifyDashboardDataChanged()
    return transaction
  },
  async remove(id: string): Promise<void> {
    await api.delete(`/transactions/${id}`)
    invalidateApiReads()
    notifyDashboardDataChanged()
  },
}
