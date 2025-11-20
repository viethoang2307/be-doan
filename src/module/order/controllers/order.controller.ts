import { buildResponse, createMetadata } from '@/exceptions/api'
import { except } from '@/exceptions/index'
import { FILTER } from '@/utils/constants/Constant'
import { Request, Response } from 'express'
import { inject, injectable } from 'tsyringe'
import { ICreateOrderRequest, IOrderFilter, IUpdateOrderRequest } from '../interfaces/order.interface'
import { OrderService } from '../services/order.service'

@injectable()
export class OrderController {
  constructor(
    @inject(OrderService)
    private readonly orderService: OrderService
  ) {}

  public createOrder = async (req: Request, res: Response) => {
    try {
      const body = req.body as Record<string, any>
      const user = (req as any).user

      if (!user) {
        throw new Error('User authentication required')
      }

      const createRequest: ICreateOrderRequest = {
        datasetId: Number.parseInt(body.datasetId, 10),
        paymentMethod: body.paymentMethod,
        transferNote: body.transferNote,
        qrContent: body.qrContent,
        user: user
      }

      if (!createRequest.datasetId || Number.isNaN(createRequest.datasetId)) {
        throw new Error('datasetId is required and must be a valid number')
      }

      const order = await this.orderService.createOrder(createRequest)
      buildResponse(res, { data: order, message: 'Tao order thanh cong' })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Khong the tao order'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  public getOrderById = async (req: Request, res: Response) => {
    try {
      const id = Number.parseInt(req.params.id, 10)
      const user = (req as any).user

      if (!user) {
        throw new Error('User authentication required')
      }

      if (Number.isNaN(id)) {
        throw new Error('Invalid order ID')
      }

      const order = await this.orderService.getOrderById(id, user.id)

      if (!order) {
        new except.NotFoundException(res, { message: 'Order not found' }).sendResponse()
        return
      }

      buildResponse(res, { data: order, message: 'Lay chi tiet order thanh cong' })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Khong the lay chi tiet order'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  public getOrders = async (req: Request, res: Response) => {
    try {
      const page = this.parsePositiveInteger(req.query.page as string, 'page', FILTER.FILTER.PAGE)
      const limit = this.parsePositiveInteger(req.query.limit as string, 'limit', FILTER.FILTER.LIMIT)
      const user = (req as any).user

      const filter: IOrderFilter = {
        page,
        limit
      }

      if (req.query.buyerId) {
        const buyerId = Number.parseInt(req.query.buyerId as string, 10)
        if (!Number.isNaN(buyerId)) {
          filter.buyerId = buyerId
        }
      }

      if (req.query.sellerId) {
        const sellerId = Number.parseInt(req.query.sellerId as string, 10)
        if (!Number.isNaN(sellerId)) {
          filter.sellerId = sellerId
        }
      }

      if (req.query.datasetId) {
        const datasetId = Number.parseInt(req.query.datasetId as string, 10)
        if (!Number.isNaN(datasetId)) {
          filter.datasetId = datasetId
        }
      }

      if (req.query.status) {
        filter.status = req.query.status as string
      }

      const { orders, total } = await this.orderService.getOrders(filter, user?.id)

      buildResponse(res, {
        data: orders,
        message: 'Lay danh sach order thanh cong',
        meta: createMetadata({
          totalItems: total,
          itemCount: orders.length,
          itemsPerPage: limit,
          currentPage: page
        })
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Khong the lay danh sach order'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  public updateOrder = async (req: Request, res: Response) => {
    try {
      const id = Number.parseInt(req.params.id, 10)
      const user = (req as any).user

      if (!user) {
        throw new Error('User authentication required')
      }

      if (Number.isNaN(id)) {
        throw new Error('Invalid order ID')
      }

      const body = req.body as Record<string, any>
      const updateData: IUpdateOrderRequest = {}

      if (body.status !== undefined) {
        updateData.status = body.status
      }

      if (body.paymentMethod !== undefined) {
        updateData.paymentMethod = body.paymentMethod
      }

      if (body.transferNote !== undefined) {
        updateData.transferNote = body.transferNote
      }

      if (body.qrContent !== undefined) {
        updateData.qrContent = body.qrContent
      }

      if (body.paymentTime !== undefined) {
        updateData.paymentTime = new Date(body.paymentTime)
      }

      if (Object.keys(updateData).length === 0) {
        throw new Error('At least one field must be provided for update')
      }

      const order = await this.orderService.updateOrder(id, user.id, updateData)
      buildResponse(res, { data: order, message: 'Cap nhat order thanh cong' })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Khong the cap nhat order'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  private parsePositiveInteger(value: string | undefined, fieldName: string, defaultValue: number): number {
    if (!value) {
      return defaultValue
    }

    const parsed = Number.parseInt(value, 10)
    if (Number.isNaN(parsed) || parsed < 1) {
      return defaultValue
    }

    return parsed
  }
}

