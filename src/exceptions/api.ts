import { FILTER, HTTP_STATUS } from '@/utils/constants/Constant'
import { Response } from 'express'
export const defaultPayload = {
  success: true,
  statusCode: HTTP_STATUS.OK,
  message: '',
  error: '',
  data: null,
  meta: null
}
export interface IMeta {
  totalItems?: number // Tổng số item trong DB
  itemCount: number // Số item thực tế trả về ở trang hiện tại
  itemsPerPage: number // Số item mỗi trang
  totalPages?: number // Tổng số trang
  currentPage: number // Trang hiện tại
}
export abstract class Payload<T> {
  success?: boolean
  statusCode?: number
  message?: string
  data?: T | null
  error?: string
  meta?: IMeta | null

  protected constructor(payload: Payload<T>) {
    Object.assign(this, payload)
  }
}
export function buildResponse<T>(res: Response, payload: Payload<T>) {
  const responsePayload = { ...defaultPayload, ...payload }
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  return res.status(responsePayload.statusCode || HTTP_STATUS.OK).json(responsePayload)
}
export function createMetadata(meta: IMeta): IMeta {
  if (!meta.currentPage) {
    meta.currentPage = FILTER.FILTER.PAGE
  }
  if (!meta.itemsPerPage) {
    meta.itemsPerPage = FILTER.FILTER.LIMIT
  }
  if (meta.totalItems && meta.itemsPerPage) {
    meta.totalPages = Math.ceil(meta.totalItems / meta.itemsPerPage)
  }
  return meta
}
