import { Payload, defaultPayload } from '@/exceptions/api'
import { HTTP_STATUS } from '@/utils/constants/Constant'
import { Response } from 'express'

export class BaseException<T> {
  payload: Payload<T>
  res: Response
  constructor(res: Response, data: Payload<T>, statusCode: number) {
    this.res = res
    this.payload = {
      ...defaultPayload,
      ...data
    }
    this.payload.statusCode = statusCode
    this.payload.success = false
  }

  sendResponse() {
    return this.res.status(this.payload.statusCode || HTTP_STATUS.INTERNAL_SERVER_ERROR).json(this.payload)
  }
}
// 401 Unauthorized
export class UnauthorizedException<TData> extends BaseException<TData> {
  constructor(res: Response, payload: Payload<TData>) {
    super(res, payload, HTTP_STATUS.UNAUTHORIZED)
  }
}

// 500 Internal Server Error
export class BusinessException<TData> extends BaseException<TData> {
  constructor(res: Response, payload: Payload<TData>) {
    super(res, payload, HTTP_STATUS.INTERNAL_SERVER_ERROR)
  }
}

// 400 Bad Request
export class BadRequestException<TData> extends BaseException<TData> {
  constructor(res: Response, payload: Payload<TData>) {
    super(res, payload, HTTP_STATUS.BAD_REQUEST)
  }
}

// 404 Not Found
export class NotFoundException<TData> extends BaseException<TData> {
  constructor(res: Response, payload: Payload<TData>) {
    super(res, payload, HTTP_STATUS.NOT_FOUND)
  }
}

// 403 Forbidden
export class ForbiddenException<TData> extends BaseException<TData> {
  constructor(res: Response, payload: Payload<TData>) {
    super(res, payload, HTTP_STATUS.FORBIDDEN)
  }
}

//409 Conflict
export class ConflictException<TData> extends BaseException<TData> {
  constructor(res: Response, payload: Payload<TData>) {
    super(res, payload, HTTP_STATUS.CONFLICT)
  }
}

// 413 Payload Too Large
export class PayloadTooLargeException<TData> extends BaseException<TData> {
  constructor(res: Response, payload: Payload<TData>) {
    super(res, payload, HTTP_STATUS.PAYLOAD_TOO_LARGE)
  }
}
