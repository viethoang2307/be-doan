import { buildResponse, createMetadata } from '@/exceptions/api'
import { except } from '@/exceptions/index'
import { PayOSWebhookVerifierService } from '@/module/payos/services/payos-webhook-verifier.service'
import { FILTER } from '@/utils/constants/Constant'
import { Request, Response } from 'express'
import { inject, injectable } from 'tsyringe'
import { IDateRangeFilter, IOrderFilter } from '../interfaces/order.interface'
import { OrderService } from '../services/order.service'
import { PaymentProcessorService } from '../services/payment-processor.service'

@injectable()
export class OrderController {
  constructor(
    @inject(OrderService)
    private readonly orderService: OrderService,
    @inject(PayOSWebhookVerifierService)
    private readonly webhookVerifier: PayOSWebhookVerifierService,
    @inject(PaymentProcessorService)
    private readonly paymentProcessor: PaymentProcessorService
  ) {}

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

      const order = await this.orderService.createOrder({
        datasetId: parsedDatasetId,
        user
      })

      // Return order with PayOS payment information
      const responseData = {
        orderId: order.id,
        orderCode: order.order_code,
        amount: order.amount,
        paymentLink: order.payment_link,
        qrContent: order.qr_content,
        status: order.status,
        datasetId: order.dataset_id,
        createdAt: order.created_at
      }

      buildResponse(res, {
        data: responseData,
        message: 'Order created successfully. Please complete payment using the provided link.'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to create order'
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

      // Include PayOS payment information in response
      const responseData = {
        id: order.id,
        orderCode: order.order_code,
        paymentLink: order.payment_link,
        amount: order.amount,
        status: order.status,
        paymentMethod: order.payment_method,
        transferNote: order.transfer_note,
        qrContent: order.qr_content,
        paymentTime: order.payment_time,
        createdAt: order.created_at,
        buyer: order.buyer,
        seller: order.seller,
        dataset: order.dataset,
        paymentLogs: order.payment_logs
      }

      buildResponse(res, { data: responseData, message: 'Order details retrieved successfully' })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to retrieve order details'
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
      const { orderId, status } = req.body
      const user = (req as any).user

      if (!user) {
        throw new Error('User authentication required')
      }

      if (!orderId) {
        throw new Error('orderId is required')
      }

      if (!status) {
        throw new Error('status is required')
      }

      const parsedOrderId = Number.parseInt(orderId, 10)
      if (Number.isNaN(parsedOrderId)) {
        throw new Error('orderId must be a valid number')
      }

      const order = await this.orderService.updateOrder(parsedOrderId, user.id, { status })
      buildResponse(res, { data: order, message: 'Cap nhat order thanh cong' })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Khong the cap nhat order'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Check payment status and update order
   * Frontend calls this after user completes payment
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

      // Check payment status from PayOS and update order
      const result = await this.orderService.checkAndUpdatePaymentStatus(orderId, user.id)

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
   * Handle PayOS webhook for payment notifications (optional)
   * PayOS will call this endpoint when payment status changes
   */
  public handlePaymentWebhook = async (req: Request, res: Response) => {
    try {
      console.log('[Webhook] Received PayOS webhook:', req.body)

      // Simple webhook handler - just acknowledge receipt
      // The actual payment verification happens via checkPaymentStatus API
      return res.status(200).json({
        success: true,
        message: 'Webhook received'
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
   * Cancel order and PayOS payment link
   */
  public cancelOrder = async (req: Request, res: Response) => {
    try {
      const { orderId, cancellationReason } = req.body
      const user = (req as any).user

      if (!user) {
        throw new Error('User authentication required')
      }

      if (!orderId) {
        throw new Error('orderId is required')
      }

      const parsedOrderId = Number.parseInt(orderId, 10)
      if (Number.isNaN(parsedOrderId)) {
        throw new Error('orderId must be a valid number')
      }

      const result = await this.orderService.cancelOrder(parsedOrderId, user.id, cancellationReason)

      buildResponse(res, {
        data: result,
        message: 'Order cancelled successfully'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to cancel order'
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

  /**
   * Get seller orders by date range
   * Default to today if no date range provided
   */
  public getOrdersByRange = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user

      if (!user) {
        throw new Error('User authentication required')
      }

      const filter: IDateRangeFilter = {
        startDate: req.query.startDate as string,
        endDate: req.query.endDate as string,
        page: this.parsePositiveInteger(req.query.page as string, 'page', FILTER.FILTER.PAGE),
        limit: this.parsePositiveInteger(req.query.limit as string, 'limit', FILTER.FILTER.LIMIT)
      }

      const { orders, total } = await this.orderService.getOrdersByRange(user.id, filter)

      buildResponse(res, {
        data: orders,
        message: 'Lấy danh sách đơn hàng thành công',
        meta: createMetadata({
          totalItems: total,
          itemCount: orders.length,
          itemsPerPage: filter.limit || FILTER.FILTER.LIMIT,
          currentPage: filter.page || FILTER.FILTER.PAGE
        })
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Không thể lấy danh sách đơn hàng'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Get total revenue for seller within date range
   */
  public getTotalRevenue = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user

      if (!user) {
        throw new Error('User authentication required')
      }

      const filter: IDateRangeFilter = {
        startDate: req.query.startDate as string,
        endDate: req.query.endDate as string
      }

      const totalRevenue = await this.orderService.getTotalRevenue(user.id, filter)

      buildResponse(res, {
        data: { totalRevenue },
        message: 'Lấy tổng doanh thu thành công'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Không thể lấy tổng doanh thu'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Get total orders count for seller within date range
   */
  public getTotalOrders = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user

      if (!user) {
        throw new Error('User authentication required')
      }

      const filter: IDateRangeFilter = {
        startDate: req.query.startDate as string,
        endDate: req.query.endDate as string
      }

      const { totalOrders, successfulOrders } = await this.orderService.getTotalOrders(user.id, filter)

      buildResponse(res, {
        data: { totalOrders, successfulOrders },
        message: 'Lấy tổng số đơn hàng thành công'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Không thể lấy tổng số đơn hàng'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Get successful orders count for buyer
   */
  public getBuyerSuccessfulOrdersCount = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user

      if (!user) {
        throw new Error('User authentication required')
      }

      const filter: IDateRangeFilter = {
        startDate: req.query.startDate as string,
        endDate: req.query.endDate as string
      }

      const successfulOrdersCount = await this.orderService.getBuyerSuccessfulOrdersCount(user.id, filter)

      buildResponse(res, {
        data: { successfulOrdersCount },
        message: 'Lấy số lượng đơn hàng thành công'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Không thể lấy số lượng đơn hàng'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Get total spending for buyer within date range
   */
  public getTotalSpending = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user

      if (!user) {
        throw new Error('User authentication required')
      }

      const filter: IDateRangeFilter = {
        startDate: req.query.startDate as string,
        endDate: req.query.endDate as string
      }

      const totalSpending = await this.orderService.getTotalSpending(user.id, filter)

      buildResponse(res, {
        data: { totalSpending },
        message: 'Lấy tổng chi tiêu thành công'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Không thể lấy tổng chi tiêu'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Get unique customer count for seller within date range
   */
  public getUniqueCustomerCount = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user

      if (!user) {
        throw new Error('User authentication required')
      }

      const filter: IDateRangeFilter = {
        startDate: req.query.startDate as string,
        endDate: req.query.endDate as string
      }

      const uniqueCustomers = await this.orderService.getUniqueCustomerCount(user.id, filter)

      buildResponse(res, {
        data: { uniqueCustomers },
        message: 'Lấy số lượng khách hàng thành công'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Không thể lấy số lượng khách hàng'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }
}
