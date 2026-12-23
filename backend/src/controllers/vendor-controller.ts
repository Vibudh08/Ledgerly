import type { RequestHandler } from 'express'
import { getValidatedRecordId } from '../middleware/validate-request.js'
import * as vendorService from '../services/vendor-service.js'

export const listVendors: RequestHandler = async (_request, response) => {
  response.json({ data: await vendorService.listVendors() })
}

export const getVendor: RequestHandler = async (request, response) => {
  response.json({ data: await vendorService.getVendor(getValidatedRecordId(request)) })
}

export const createVendor: RequestHandler = async (request, response) => {
  const vendor = await vendorService.createVendor(request.body)
  response.status(201).json({ data: vendor })
}

export const updateVendor: RequestHandler = async (request, response) => {
  response.json({ data: await vendorService.updateVendor(getValidatedRecordId(request), request.body) })
}

export const deleteVendor: RequestHandler = async (request, response) => {
  await vendorService.deleteVendor(getValidatedRecordId(request))
  response.status(204).end()
}
