import { z } from 'zod'
import { api, getApiData, invalidateApiReads } from './api'
import { parseApiData } from './parseApiData'
import { vendorSchema, type VendorResponse } from './resourceSchemas'
import type { VendorWrite } from '../types/resources'

export const vendorService = {
  async list(): Promise<VendorResponse[]> {
    return parseApiData(await getApiData('/vendors'), z.array(vendorSchema))
  },
  async get(id: string): Promise<VendorResponse> {
    return parseApiData(await getApiData(`/vendors/${id}`), vendorSchema)
  },
  async create(input: VendorWrite): Promise<VendorResponse> {
    const vendor = parseApiData((await api.post<unknown>('/vendors', input)).data, vendorSchema)
    invalidateApiReads()
    return vendor
  },
  async update(id: string, input: VendorWrite): Promise<VendorResponse> {
    const vendor = parseApiData((await api.put<unknown>(`/vendors/${id}`, input)).data, vendorSchema)
    invalidateApiReads()
    return vendor
  },
  async remove(id: string): Promise<void> {
    await api.delete(`/vendors/${id}`)
    invalidateApiReads()
  },
}
