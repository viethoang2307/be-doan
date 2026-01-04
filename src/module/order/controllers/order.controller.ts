import { buildResponse, createMetadata } from '@/exceptions/api'
import { except } from '@/exceptions/index'
import { PayOSWebhookVerifierService } from '@/module/payos/services/payos-webhook-verifier.service'
import { FILTER } from '@/utils/constants/Constant'
import { Request, Response } from 'express'
import { inject, injectable } from 'tsyringe'
import { IDateRangeFilter, IOrderFilter } from '../interfaces/order.interface'
import { OrderService } from '../services/order.service'

@injectable()
export class OrderController {
  constructor(
    @inject(OrderService)
    private readonly orderService: OrderService,
    @inject(PayOSWebhookVerifierService)
    private readonly webhookVerifier: PayOSWebhookVerifierService
  ) {}

  /**
   * Create order + PaymentTransaction + PayOS payment link
   */
  public createOrder = async (req: Request, res: Response) => {
    try {
      const { datasetId } = req.body
      const user = (req as any).user

      if (!user) {
        throw new Error('User authentication required')
      }

      if (!datasetId) {
        throw new Error('datasetId is required')
      }

      const parsedDatasetId = Number.parseInt(datasetId, 10)
      if (Number.isNaN(parsedDatasetId)) {
        throw new Error('datasetId must be a valid number')
      }

      const result = await this.orderService.createOrder({
        datasetId: parsedDatasetId,
        user
      })

      buildResponse(res, {
        data: {
          orderId: result.order.id,
          orderCode: result.paymentTransaction.order_code,
          status: result.order.status,
          paymentLink: result.paymentTransaction.payment_link,
          qrContent: result.paymentTransaction.qr_content,
          expiredAt: result.paymentTransaction.expired_at
        },
        message: 'Order created successfully. Please complete payment using the provided link.'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to create order'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Check payment status
   */
  public checkPaymentStatus = async (req: Request, res: Response) => {
    try {
      const orderId = Number.parseInt(req.params.id, 10)
      const user = (req as any).user

      if (!user) {
        throw new Error('User authentication required')
      }

      if (Number.isNaN(orderId)) {
        throw new Error('Invalid order ID')
      }

      const result = await this.orderService.checkPaymentStatus(orderId, user.id)

      buildResponse(res, {
        data: result,
        message: result.isPaid ? 'Payment confirmed successfully' : 'Payment is still pending'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to check payment status'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Handle PayOS webhook
   */
  public handlePaymentWebhook = async (req: Request, res: Response) => {
    try {
      console.log('[Webhook] Received PayOS webhook:', req.body)

      // Verify webhook signature
      const signature = (req.headers['x-payos-signature'] as string) || req.body.signature
      const verifyResult = this.webhookVerifier.verifyWebhookSignature(req.body, signature)
      if (!verifyResult.isValid) {
        console.error('[Webhook] Invalid signature:', verifyResult.message)
        return res.status(400).json({ success: false, message: verifyResult.message })
      }

      // Process webhook
      const result = await this.orderService.processWebhook(req.body.data)

      return res.status(200).json({
        success: result.success,
        message: result.message
      })
    } catch (error) {
      console.error('[Webhook] Error:', error)
      return res.status(500).json({
        success: false,
        message: 'Internal server error'
      })
    }
  }

  /**
   * Cancel order
   */
  public cancelOrder = async (req: Request, res: Response) => {
    try {
      const orderId = Number.parseInt(req.params.id || req.body.orderId, 10)
      const { cancellationReason } = req.body
      const user = (req as any).user

      if (!user) {
        throw new Error('User authentication required')
      }

      if (Number.isNaN(orderId)) {
        throw new Error('Invalid order ID')
      }

      const result = await this.orderService.cancelOrder(orderId, user.id, cancellationReason)

      buildResponse(res, {
        data: result,
        message: result.message
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to cancel order'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Get order by ID
   */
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

      // Get latest payment transaction info
      const latestTransaction = order.payment_transactions?.[0]

      buildResponse(res, {
        data: {
          ...order,
          paymentLink: latestTransaction?.payment_link,
          qrContent: latestTransaction?.qr_content,
          orderCode: latestTransaction?.order_code
        },
        message: 'Order details retrieved successfully'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to retrieve order details'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Get orders list
   */
  public getOrders = async (req: Request, res: Response) => {
    try {
      const page = this.parsePositiveInteger(req.query.page as string, FILTER.FILTER.PAGE)
      const limit = this.parsePositiveInteger(req.query.limit as string, FILTER.FILTER.LIMIT)
      const user = (req as any).user

      const filter: IOrderFilter = { page, limit }

      if (req.query.buyerId) {
        const buyerId = Number.parseInt(req.query.buyerId as string, 10)
        if (!Number.isNaN(buyerId)) filter.buyerId = buyerId
      }

      if (req.query.sellerId) {
        const sellerId = Number.parseInt(req.query.sellerId as string, 10)
        if (!Number.isNaN(sellerId)) filter.sellerId = sellerId
      }

      if (req.query.datasetId) {
        const datasetId = Number.parseInt(req.query.datasetId as string, 10)
        if (!Number.isNaN(datasetId)) filter.datasetId = datasetId
      }

      if (req.query.status) {
        filter.status = req.query.status as string
      }

      const { orders, total } = await this.orderService.getOrders(filter, user?.id)

      buildResponse(res, {
        data: orders,
        message: 'Orders retrieved successfully',
        meta: createMetadata({
          totalItems: total,
          itemCount: orders.length,
          itemsPerPage: limit,
          currentPage: page
        })
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to get orders'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Update order
   */
  public updateOrder = async (req: Request, res: Response) => {
    try {
      const { orderId, status } = req.body
      const user = (req as any).user

      if (!user) throw new Error('User authentication required')
      if (!orderId) throw new Error('orderId is required')
      if (!status) throw new Error('status is required')

      const parsedOrderId = Number.parseInt(orderId, 10)
      if (Number.isNaN(parsedOrderId)) throw new Error('orderId must be a valid number')

      const order = await this.orderService.updateOrder(parsedOrderId, user.id, { status })
      buildResponse(res, { data: order, message: 'Order updated successfully' })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update order'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  private parsePositiveInteger(value: string | undefined, defaultValue: number): number {
    if (!value) return defaultValue
    const parsed = Number.parseInt(value, 10)
    return Number.isNaN(parsed) || parsed < 1 ? defaultValue : parsed
  }

  // ============ Statistics Endpoints ============

  public getOrdersByRange = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user
      if (!user) throw new Error('User authentication required')

      const filter: IDateRangeFilter = {
        startDate: req.query.startDate as string,
        endDate: req.query.endDate as string,
        page: this.parsePositiveInteger(req.query.page as string, FILTER.FILTER.PAGE),
        limit: this.parsePositiveInteger(req.query.limit as string, FILTER.FILTER.LIMIT)
      }

      const { orders, total } = await this.orderService.getOrdersByRange(user.id, filter)

      buildResponse(res, {
        data: orders,
        message: 'Orders retrieved successfully',
        meta: createMetadata({
          totalItems: total,
          itemCount: orders.length,
          itemsPerPage: filter.limit || FILTER.FILTER.LIMIT,
          currentPage: filter.page || FILTER.FILTER.PAGE
        })
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to get orders'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  public getTotalRevenue = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user
      if (!user) throw new Error('User authentication required')

      const filter: IDateRangeFilter = {
        startDate: req.query.startDate as string,
        endDate: req.query.endDate as string
      }

      const totalRevenue = await this.orderService.getTotalRevenue(user.id, filter)

      buildResponse(res, {
        data: { totalRevenue },
        message: 'Total revenue retrieved successfully'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to get total revenue'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  public getTotalOrders = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user
      if (!user) throw new Error('User authentication required')

      const filter: IDateRangeFilter = {
        startDate: req.query.startDate as string,
        endDate: req.query.endDate as string
      }

      const { totalOrders, successfulOrders } = await this.orderService.getTotalOrders(user.id, filter)

      buildResponse(res, {
        data: { totalOrders, successfulOrders },
        message: 'Total orders retrieved successfully'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to get total orders'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  public getBuyerSuccessfulOrdersCount = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user
      if (!user) throw new Error('User authentication required')

      const filter: IDateRangeFilter = {
        startDate: req.query.startDate as string,
        endDate: req.query.endDate as string
      }

      const successfulOrdersCount = await this.orderService.getBuyerSuccessfulOrdersCount(user.id, filter)

      buildResponse(res, {
        data: { successfulOrdersCount },
        message: 'Successful orders count retrieved successfully'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to get orders count'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  public getTotalSpending = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user
      if (!user) throw new Error('User authentication required')

      const filter: IDateRangeFilter = {
        startDate: req.query.startDate as string,
        endDate: req.query.endDate as string
      }

      const totalSpending = await this.orderService.getTotalSpending(user.id, filter)

      buildResponse(res, {
        data: { totalSpending },
        message: 'Total spending retrieved successfully'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to get total spending'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  public getUniqueCustomerCount = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user
      if (!user) throw new Error('User authentication required')

      const filter: IDateRangeFilter = {
        startDate: req.query.startDate as string,
        endDate: req.query.endDate as string
      }

      const uniqueCustomers = await this.orderService.getUniqueCustomerCount(user.id, filter)

      buildResponse(res, {
        data: { uniqueCustomers },
        message: 'Unique customers count retrieved successfully'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to get unique customers'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }
}
