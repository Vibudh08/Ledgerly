import type { RequestHandler } from 'express'
import { HttpError } from '../types/http-error.js'

export const notFoundHandler: RequestHandler = (request, _response, next) => {
  next(new HttpError(404, 'ROUTE_NOT_FOUND', `No route matches ${request.method} ${request.path}.`))
}
