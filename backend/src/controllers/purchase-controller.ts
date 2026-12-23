import type { RequestHandler } from 'express'
import { getValidatedRecordId } from '../middleware/validate-request.js'
import * as purchaseService from '../services/purchase-service.js'

export const listPurchases: RequestHandler = async (_request, response) => {
  response.json({ data: await purchaseService.listPurchases() })
}

export const getPurchase: RequestHandler = async (request, response) => {
  response.json({ data: await purchaseService.getPurchase(getValidatedRecordId(request)) })
}

export const createPurchase: RequestHandler = async (request, response) => {
  const purchase = await purchaseService.createPurchase(request.body)
  response.status(201).json({ data: purchase })
}

export const updatePurchase: RequestHandler = async (request, response) => {
  response.json({ data: await purchaseService.updatePurchase(getValidatedRecordId(request), request.body) })
}

export const deletePurchase: RequestHandler = async (request, response) => {
  await purchaseService.deletePurchase(getValidatedRecordId(request))
  response.status(204).end()
}
