import { getPrismaClient } from '../config/prisma.js'
import { HttpError } from '../types/http-error.js'
import type { z } from 'zod'
import { createVendorSchema, updateVendorSchema } from '../validators/vendor.js'
import { toVendorResponse } from './response-mappers.js'

export type CreateVendorInput = z.infer<typeof createVendorSchema>
export type UpdateVendorInput = z.infer<typeof updateVendorSchema>

export async function listVendors() {
  const vendors = await getPrismaClient().vendor.findMany({ orderBy: [{ name: 'asc' }, { createdAt: 'desc' }] })
  return vendors.map(toVendorResponse)
}

export async function getVendor(id: string) {
  const vendor = await getPrismaClient().vendor.findUnique({ where: { id } })
  if (!vendor) throw new HttpError(404, 'VENDOR_NOT_FOUND', 'Vendor was not found.')
  return toVendorResponse(vendor)
}

export async function createVendor(input: CreateVendorInput) {
  const vendor = await getPrismaClient().vendor.create({
    data: {
      name: input.name,
      phone: input.phone,
      gstin: input.gstin ?? null,
      registrationStatus: input.registrationStatus,
      address: input.address,
      email: input.email ?? null,
    },
  })
  return toVendorResponse(vendor)
}

export async function updateVendor(id: string, input: UpdateVendorInput) {
  const vendor = await getPrismaClient().vendor.update({ where: { id }, data: input })
  return toVendorResponse(vendor)
}

export async function deleteVendor(id: string): Promise<void> {
  const db = getPrismaClient()
  const vendor = await db.vendor.findUnique({ where: { id }, select: { id: true } })
  if (!vendor) throw new HttpError(404, 'VENDOR_NOT_FOUND', 'Vendor was not found.')

  const purchaseCount = await db.purchase.count({ where: { vendorId: id } })
  if (purchaseCount > 0) {
    throw new HttpError(409, 'VENDOR_HAS_PURCHASES', 'Vendor cannot be deleted while purchases reference it.')
  }

  await db.vendor.delete({ where: { id } })
}
