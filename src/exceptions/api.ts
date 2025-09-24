import { HTTP_STATUS } from '@/utils/constants/Constant'
import { Response } from 'express'
export const defaultPayload = {
  success: true,
  statusCode: HTTP_STATUS.OK,
  message: '',
  error: '',
  data: null,
  meta: null
}
export abstract class Payload<T> {
  success?: boolean
  statusCode?: number
  message?: string
  data?: T | null
  error?: string
  meta?: null

  protected constructor(payload: Payload<T>) {
    Object.assign(this, payload)
  }
}
export function buildResponse<T>(res: Response, payload: Payload<T>) {
  const responsePayload = { ...defaultPayload, ...payload }
  return res.status(responsePayload.statusCode || HTTP_STATUS.OK).json(responsePayload)
}
