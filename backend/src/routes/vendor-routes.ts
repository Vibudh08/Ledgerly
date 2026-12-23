import { Router } from 'express'
import * as controller from '../controllers/vendor-controller.js'
import { validateBody, validateParams } from '../middleware/validate-request.js'
import { recordIdParamsSchema } from '../validators/common.js'
import { createVendorSchema, updateVendorSchema } from '../validators/vendor.js'

export const vendorRoutes = Router()
vendorRoutes.get('/vendors', controller.listVendors)
vendorRoutes.get('/vendors/:id', validateParams(recordIdParamsSchema), controller.getVendor)
vendorRoutes.post('/vendors', validateBody(createVendorSchema), controller.createVendor)
vendorRoutes.put('/vendors/:id', validateParams(recordIdParamsSchema), validateBody(updateVendorSchema), controller.updateVendor)
vendorRoutes.delete('/vendors/:id', validateParams(recordIdParamsSchema), controller.deleteVendor)
