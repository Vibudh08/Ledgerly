import { Router } from 'express'
import * as controller from '../controllers/purchase-controller.js'
import { validateBody, validateParams } from '../middleware/validate-request.js'
import { recordIdParamsSchema } from '../validators/common.js'
import { createPurchaseSchema, updatePurchaseSchema } from '../validators/purchase.js'

export const purchaseRoutes = Router()
purchaseRoutes.get('/purchases', controller.listPurchases)
purchaseRoutes.get('/purchases/:id', validateParams(recordIdParamsSchema), controller.getPurchase)
purchaseRoutes.post('/purchases', validateBody(createPurchaseSchema), controller.createPurchase)
purchaseRoutes.put('/purchases/:id', validateParams(recordIdParamsSchema), validateBody(updatePurchaseSchema), controller.updatePurchase)
purchaseRoutes.delete('/purchases/:id', validateParams(recordIdParamsSchema), controller.deletePurchase)
