import { OrderEntity } from '@/models/entity/order.entity'
import { PayOSClientService } from '@/module/payos/services/payos-client.service'
import { WalletService } from '@/module/wallet/services/wallet.service'
import { datasetRepository } from '@/repository/datasetRepo/dataset.repository'
import { orderRepository } from '@/repository/orderRepo/order.repository'
import { FILTER } from '@/utils/constants/Constant'
import { generateOrderCode } from '@/utils/order-code-generator'
import { inject, injectable } from 'tsyringe'
import {
  ICreateOrderRequest,
  IDateRangeFilter,
  IOrderFilter,
  ISellerOrderItem,
  IUpdateOrderRequest
} from '../interfaces/order.interface'

@injectable()
export class OrderService {
  constructor(
    @inject(PayOSClientService) private payosClient: PayOSClientService,
    @inject(WalletService) private walletService: WalletService
  ) {}
  /**
   * Create a new order
   */
  public async createOrder(request: ICreateOrderRequest): Promise<OrderEntity> {
    const user = request.user
    if (!user || !user.id) {
      throw new Error('User is required to create an order')
    }

    // Get dataset to get seller and price
    const dataset = await datasetRepository.findOne({
      where: { id: request.datasetId },
      relations: ['user']
    })

    if (!dataset) {
      throw new Error('Dataset not found')
    }

    // Check if user is trying to buy their own dataset
    if (dataset.user.id === user.id) {
      throw new Error('You cannot purchase your own dataset')
    }

    // Check if dataset is public
    if (dataset.visibility !== 'public') {
      throw new Error('Dataset is not available for purchase')
    }

    // Check if user already has a PAID order for this dataset
    const existingOrder = await orderRepository.findOne({
      where: {
        buyer_id: user.id,
        dataset_id: request.datasetId,
        status: 'PAID'
      }
    })

    if (existingOrder) {
      throw new Error('You already have a paid order for this dataset')
    }

    // Generate unique order code
    const orderCode = await generateOrderCode()

    // Validate dataset price
    if (!dataset.price || dataset.price <= 0) {
      throw new Error('Dataset price is invalid')
    }

    // PayOS requirements: amount must be integer, description max 25 chars
    const amount = Math.round(dataset.price) // Convert to integer
    const description = `Mua dataset #${dataset.id}`.substring(0, 25)

    // Create PayOS payment link
    let paymentLink = ''
    let qrContent = ''

    try {
      const paymentResponse = await this.payosClient.createPaymentLink({
        orderCode,
        amount,
        description,
        buyerName: user.name || user.username,
        buyerEmail: user.email,
        returnUrl: process.env.PAYOS_RETURN_URL || 'https://yourdomain.com/payment/success',
        cancelUrl: process.env.PAYOS_CANCEL_URL || 'https://yourdomain.com/payment/cancel',
        items: [
          {
            name: dataset.name.substring(0, 50),
            quantity: 1,
            price: amount // Use rounded amount
          }
        ]
      })

      paymentLink = paymentResponse.data.checkoutUrl
      qrContent = paymentResponse.data.qrCode
    } catch (error) {
      console.error('PayOS payment link creation failed:', error)
      throw new Error('Failed to create payment link. Please try again later.')
    }

    // Create order with PENDING_PAYMENT status
    const newOrder = orderRepository.create({
      buyer_id: user.id,
      seller_id: dataset.user.id,
      dataset_id: request.datasetId,
      amount: dataset.price,
      status: 'PENDING_PAYMENT',
      order_code: orderCode,
      payment_link: paymentLink,
      payment_method: 'PAYOS',
      transfer_note: description, // Use same description as PayOS
      qr_content: qrContent
    })

    const savedOrder = await orderRepository.save(newOrder)

    // Reload with relations
    const order = await orderRepository.findOne({
      where: { id: savedOrder.id },
      relations: ['buyer', 'seller', 'dataset']
    })

    return order || savedOrder
  }

  /**
   * Get order by ID
   */
  public async getOrderById(id: number, userId?: number): Promise<OrderEntity | null> {
    const order = await orderRepository.findOne({
      where: { id },
      relations: ['buyer', 'seller', 'dataset', 'payment_logs']
    })

    // If userId provided, check if user has access to this order
    if (order && userId) {
      if (order.buyer_id !== userId && order.seller_id !== userId) {
        throw new Error('You do not have permission to view this order')
      }
    }

    return order
  }

  /**
   * Get orders with filters
   */
  public async getOrders(filter: IOrderFilter, userId?: number): Promise<{ orders: OrderEntity[]; total: number }> {
    const page = filter.page || FILTER.FILTER.PAGE
    const limit = filter.limit || FILTER.FILTER.LIMIT
    const skip = (page - 1) * limit

    const queryBuilder = orderRepository
      .createQueryBuilder('order')
      .leftJoinAndSelect('order.buyer', 'buyer')
      .leftJoinAndSelect('order.seller', 'seller')
      .leftJoinAndSelect('order.dataset', 'dataset')

    // If userId provided, only show orders where user is buyer or seller
    if (userId) {
      queryBuilder.andWhere('(order.buyer_id = :userId OR order.seller_id = :userId)', { userId })
    }

    if (filter.buyerId) {
      queryBuilder.andWhere('order.buyer_id = :buyerId', { buyerId: filter.buyerId })
    }

    if (filter.sellerId) {
      queryBuilder.andWhere('order.seller_id = :sellerId', { sellerId: filter.sellerId })
    }

    if (filter.datasetId) {
      queryBuilder.andWhere('order.dataset_id = :datasetId', { datasetId: filter.datasetId })
    }

    if (filter.status) {
      queryBuilder.andWhere('order.status = :status', { status: filter.status })
    }

    const total = await queryBuilder.getCount()

    const orders = await queryBuilder.orderBy('order.created_at', 'DESC').skip(skip).take(limit).getMany()

    return { orders, total }
  }

  /**
   * Update order
   * Only buyer or seller can update their orders
   */
  public async updateOrder(orderId: number, userId: number, updateData: IUpdateOrderRequest): Promise<OrderEntity> {
    const order = await orderRepository.findOne({
      where: { id: orderId }
    })

    if (!order) {
      throw new Error('Order not found')
    }

    // Check if user is buyer or seller
    if (order.buyer_id !== userId && order.seller_id !== userId) {
      throw new Error('You can only update your own orders')
    }

    // Validate status values
    const validStatuses = ['PENDING_PAYMENT', 'PAID', 'FAILED', 'CANCELLED']
    if (!validStatuses.includes(updateData.status)) {
      throw new Error(`Invalid status. Must be one of: ${validStatuses.join(', ')}`)
    }

    // Update status
    order.status = updateData.status

    // If status is PAID or CANCELLED, set payment_time
    if (updateData.status === 'PAID' || updateData.status === 'CANCELLED') {
      order.payment_time = new Date()
    }

    const updatedOrder = await orderRepository.save(order)

    // Reload with relations
    const finalOrder = await orderRepository.findOne({
      where: { id: updatedOrder.id },
      relations: ['buyer', 'seller', 'dataset', 'payment_logs']
    })

    return finalOrder || updatedOrder
  }

  /**
   * Check payment status from PayOS and update order
   * Handles PAID, CANCELLED, and PENDING statuses from PayOS
   */
  public async checkAndUpdatePaymentStatus(
    orderId: number,
    userId: number
  ): Promise<{
    orderId: number
    status: string
    isPaid: boolean
    paymentTime?: Date
  }> {
    // Get order
    const order = await orderRepository.findOne({
      where: { id: orderId },
      relations: ['buyer', 'seller', 'dataset']
    })

    if (!order) {
      throw new Error('Order not found')
    }

    // Check if user is buyer or seller
    if (order.buyer_id !== userId && order.seller_id !== userId) {
      throw new Error('You do not have permission to check this order')
    }

    // If already paid, return current status
    if (order.status === 'PAID') {
      return {
        orderId: order.id,
        status: order.status,
        isPaid: true,
        paymentTime: order.payment_time
      }
    }

    // If already cancelled locally, return current status
    if (order.status === 'CANCELLED') {
      return {
        orderId: order.id,
        status: order.status,
        isPaid: false,
        paymentTime: order.payment_time
      }
    }

    // Check payment status from PayOS
    try {
      const paymentInfo = await this.payosClient.getPaymentInfo({
        orderCode: order.order_code!
      })

      console.log('[Order Service] PayOS payment info:', paymentInfo)

      // Check if payment is completed
      if (paymentInfo.data.status === 'PAID') {
        // Update order status
        order.status = 'PAID'
        order.payment_time = new Date()
        await orderRepository.save(order)

        // Create payment log
        const { paymentLogRepository } = await import('@/repository/paymentLogRepo/paymentLog.repository')

        // Check if payment log already exists
        const existingLog = await paymentLogRepository.findOne({
          where: { order_id: order.id }
        })

        if (!existingLog && paymentInfo.data.transactions && paymentInfo.data.transactions.length > 0) {
          const transaction = paymentInfo.data.transactions[0]

          const paymentLog = paymentLogRepository.create({
            order_id: order.id,
            status: 'PAID',
            transaction_id: transaction.reference,
            bank_code: transaction.counterAccountBankId || 'UNKNOWN',
            amount: transaction.amount,
            sender_amount: transaction.amount,
            webhook_receive_time: new Date(),
            webhook_payload: JSON.stringify(paymentInfo.data)
          })

          await paymentLogRepository.save(paymentLog)
        }

        // Credit seller wallet automatically
        try {
          await this.walletService.creditWallet(order.seller_id, order.amount, order.id)
          console.log('[Order Service] Seller wallet credited:', {
            sellerId: order.seller_id,
            amount: order.amount,
            orderId: order.id
          })
        } catch (error) {
          console.error('[Order Service] Error crediting seller wallet:', error)
          // Don't fail the payment confirmation if wallet credit fails
        }

        return {
          orderId: order.id,
          status: 'PAID',
          isPaid: true,
          paymentTime: order.payment_time
        }
      }

      // Check if payment was cancelled on PayOS (user cancelled on PayOS page)
      if (paymentInfo.data.status === 'CANCELLED') {
        console.log('[Order Service] Payment was cancelled on PayOS, updating local order')
        order.status = 'CANCELLED'
        order.payment_time = new Date()
        await orderRepository.save(order)

        return {
          orderId: order.id,
          status: 'CANCELLED',
          isPaid: false,
          paymentTime: order.payment_time
        }
      }

      // Check if payment expired on PayOS
      if (paymentInfo.data.status === 'EXPIRED') {
        console.log('[Order Service] Payment expired on PayOS, updating local order')
        order.status = 'CANCELLED'
        order.payment_time = new Date()
        await orderRepository.save(order)

        return {
          orderId: order.id,
          status: 'CANCELLED',
          isPaid: false,
          paymentTime: order.payment_time
        }
      }

      // Payment still pending
      return {
        orderId: order.id,
        status: order.status,
        isPaid: false
      }
    } catch (error) {
      console.error('[Order Service] Error checking payment status:', error)
      throw new Error('Failed to check payment status from PayOS')
    }
  }

  /**
   * Cancel order and PayOS payment link
   */
  public async cancelOrder(
    orderId: number,
    userId: number,
    cancellationReason?: string
  ): Promise<{
    orderId: number
    status: string
    cancelled: boolean
    payosCancelled: boolean
  }> {
    // Get order
    const order = await orderRepository.findOne({
      where: { id: orderId },
      relations: ['buyer', 'seller']
    })

    if (!order) {
      throw new Error('Order not found')
    }

    // Check if user is buyer or seller
    if (order.buyer_id !== userId && order.seller_id !== userId) {
      throw new Error('You do not have permission to cancel this order')
    }

    // Check if order can be cancelled
    if (order.status === 'PAID') {
      throw new Error('Cannot cancel a paid order')
    }

    if (order.status === 'CANCELLED') {
      throw new Error('Order is already cancelled')
    }

    // First, check current payment status from PayOS before cancelling
    if (order.order_code) {
      try {
        const paymentInfo = await this.payosClient.getPaymentInfo({
          orderCode: order.order_code
        })
        console.log('[Order Service] Current PayOS status:', paymentInfo.data.status)

        // If already paid on PayOS, don't allow cancel
        if (paymentInfo.data.status === 'PAID') {
          // Update local order to PAID
          order.status = 'PAID'
          order.payment_time = new Date()
          await orderRepository.save(order)
          throw new Error('Cannot cancel - payment has already been completed on PayOS')
        }

        // If already cancelled on PayOS, just update local status
        if (paymentInfo.data.status === 'CANCELLED') {
          order.status = 'CANCELLED'
          order.payment_time = new Date()
          await orderRepository.save(order)
          return {
            orderId: order.id,
            status: 'CANCELLED',
            cancelled: true,
            payosCancelled: true
          }
        }
      } catch (error: any) {
        // If error is about payment already completed, rethrow
        if (error.message?.includes('Cannot cancel')) {
          throw error
        }
        console.error('[Order Service] Error checking PayOS status:', error)
      }
    }

    // Cancel PayOS payment link
    let payosCancelled = false
    if (order.order_code) {
      try {
        const cancelResponse = await this.payosClient.cancelPayment({
          orderCode: order.order_code,
          cancellationReason: cancellationReason || 'User cancelled order'
        })
        console.log('[Order Service] PayOS cancel response:', cancelResponse)

        if (cancelResponse.code === '00') {
          payosCancelled = true
          console.log('[Order Service] PayOS payment cancelled successfully:', order.order_code)
        } else {
          console.error('[Order Service] PayOS cancel failed:', cancelResponse.desc)
          throw new Error(`Failed to cancel payment on PayOS: ${cancelResponse.desc}`)
        }
      } catch (error: any) {
        console.error('[Order Service] Error cancelling PayOS payment:', error)
        // Check if error indicates payment was already processed
        if (error.message?.includes('PAID') || error.message?.includes('already')) {
          throw new Error('Cannot cancel - payment may have been completed. Please check payment status.')
        }
        throw new Error(`Failed to cancel payment on PayOS: ${error.message}`)
      }
    }

    // Update order status only after PayOS cancellation succeeds
    order.status = 'CANCELLED'
    order.payment_time = new Date()
    await orderRepository.save(order)

    return {
      orderId: order.id,
      status: 'CANCELLED',
      cancelled: true,
      payosCancelled
    }
  }

  /**
   * Parse date range filter, default to today if not provided
   */
  private parseDateRange(filter: IDateRangeFilter): { startDate: Date; endDate: Date } {
    const today = new Date()

    let startDate: Date
    let endDate: Date

    if (filter.startDate) {
      // Parse yyyy-mm-dd format
      const [year, month, day] = filter.startDate.split('-').map(Number)
      startDate = new Date(year, month - 1, day, 0, 0, 0, 0)
    } else {
      // Default to start of today
      startDate = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0, 0)
    }

    if (filter.endDate) {
      // Parse yyyy-mm-dd format
      const [year, month, day] = filter.endDate.split('-').map(Number)
      endDate = new Date(year, month - 1, day, 23, 59, 59, 999)
    } else {
      // Default to end of today
      endDate = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59, 999)
    }

    return { startDate, endDate }
  }

  /**
   * Validate date format (yyyy-mm-dd)
   */
  private validateDateFormat(dateStr: string): boolean {
    const regex = /^\d{4}-\d{2}-\d{2}$/
    if (!regex.test(dateStr)) return false

    const [year, month, day] = dateStr.split('-').map(Number)
    const date = new Date(year, month - 1, day)
    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
  }

  /**
   * Get seller orders by date range
   */
  public async getOrdersByRange(
    sellerId: number,
    filter: IDateRangeFilter
  ): Promise<{ orders: ISellerOrderItem[]; total: number }> {
    // Validate date formats if provided
    if (filter.startDate && !this.validateDateFormat(filter.startDate)) {
      throw new Error('Invalid startDate format. Use yyyy-mm-dd')
    }
    if (filter.endDate && !this.validateDateFormat(filter.endDate)) {
      throw new Error('Invalid endDate format. Use yyyy-mm-dd')
    }

    const { startDate, endDate } = this.parseDateRange(filter)
    const page = filter.page || FILTER.FILTER.PAGE
    const limit = filter.limit || FILTER.FILTER.LIMIT
    const skip = (page - 1) * limit

    const queryBuilder = orderRepository
      .createQueryBuilder('order')
      .leftJoinAndSelect('order.buyer', 'buyer')
      .leftJoinAndSelect('order.dataset', 'dataset')
      .where('order.seller_id = :sellerId', { sellerId })
      .andWhere('order.created_at >= :startDate', { startDate })
      .andWhere('order.created_at <= :endDate', { endDate })

    const total = await queryBuilder.getCount()

    const orders = await queryBuilder.orderBy('order.created_at', 'DESC').skip(skip).take(limit).getMany()

    const orderItems: ISellerOrderItem[] = orders.map((order) => ({
      date: order.created_at,
      orderCode: order.order_code || `ORD-${order.id}`,
      buyerName: order.buyer?.displayName || order.buyer?.email || 'Unknown',
      datasetName: order.dataset?.name || 'Unknown Dataset',
      amount: order.amount,
      status: order.status
    }))

    return { orders: orderItems, total }
  }

  /**
   * Get total revenue for seller within date range
   */
  public async getTotalRevenue(sellerId: number, filter: IDateRangeFilter): Promise<number> {
    // Validate date formats if provided
    if (filter.startDate && !this.validateDateFormat(filter.startDate)) {
      throw new Error('Invalid startDate format. Use yyyy-mm-dd')
    }
    if (filter.endDate && !this.validateDateFormat(filter.endDate)) {
      throw new Error('Invalid endDate format. Use yyyy-mm-dd')
    }

    const { startDate, endDate } = this.parseDateRange(filter)

    const result = await orderRepository
      .createQueryBuilder('order')
      .select('SUM(order.amount)', 'totalRevenue')
      .where('order.seller_id = :sellerId', { sellerId })
      .andWhere('order.status = :status', { status: 'PAID' })
      .andWhere('order.created_at >= :startDate', { startDate })
      .andWhere('order.created_at <= :endDate', { endDate })
      .getRawOne()

    return Number(result?.totalRevenue) || 0
  }

  /**
   * Get total orders count for seller within date range
   */
  public async getTotalOrders(
    sellerId: number,
    filter: IDateRangeFilter
  ): Promise<{ totalOrders: number; successfulOrders: number }> {
    // Validate date formats if provided
    if (filter.startDate && !this.validateDateFormat(filter.startDate)) {
      throw new Error('Invalid startDate format. Use yyyy-mm-dd')
    }
    if (filter.endDate && !this.validateDateFormat(filter.endDate)) {
      throw new Error('Invalid endDate format. Use yyyy-mm-dd')
    }

    const { startDate, endDate } = this.parseDateRange(filter)

    const totalOrders = await orderRepository
      .createQueryBuilder('order')
      .where('order.seller_id = :sellerId', { sellerId })
      .andWhere('order.created_at >= :startDate', { startDate })
      .andWhere('order.created_at <= :endDate', { endDate })
      .getCount()

    const successfulOrders = await orderRepository
      .createQueryBuilder('order')
      .where('order.seller_id = :sellerId', { sellerId })
      .andWhere('order.status = :status', { status: 'PAID' })
      .andWhere('order.created_at >= :startDate', { startDate })
      .andWhere('order.created_at <= :endDate', { endDate })
      .getCount()

    return { totalOrders, successfulOrders }
  }

  /**
   * Get successful orders count for buyer
   */
  public async getBuyerSuccessfulOrdersCount(buyerId: number, filter: IDateRangeFilter): Promise<number> {
    // Validate date formats if provided
    if (filter.startDate && !this.validateDateFormat(filter.startDate)) {
      throw new Error('Invalid startDate format. Use yyyy-mm-dd')
    }
    if (filter.endDate && !this.validateDateFormat(filter.endDate)) {
      throw new Error('Invalid endDate format. Use yyyy-mm-dd')
    }

    const { startDate, endDate } = this.parseDateRange(filter)

    const count = await orderRepository
      .createQueryBuilder('order')
      .where('order.buyer_id = :buyerId', { buyerId })
      .andWhere('order.status = :status', { status: 'PAID' })
      .andWhere('order.created_at >= :startDate', { startDate })
      .andWhere('order.created_at <= :endDate', { endDate })
      .getCount()

    return count
  }

  /**
   * Get total spending for buyer within date range
   */
  public async getTotalSpending(buyerId: number, filter: IDateRangeFilter): Promise<number> {
    // Validate date formats if provided
    if (filter.startDate && !this.validateDateFormat(filter.startDate)) {
      throw new Error('Invalid startDate format. Use yyyy-mm-dd')
    }
    if (filter.endDate && !this.validateDateFormat(filter.endDate)) {
      throw new Error('Invalid endDate format. Use yyyy-mm-dd')
    }

    const { startDate, endDate } = this.parseDateRange(filter)

    const result = await orderRepository
      .createQueryBuilder('order')
      .select('SUM(order.amount)', 'totalSpending')
      .where('order.buyer_id = :buyerId', { buyerId })
      .andWhere('order.status = :status', { status: 'PAID' })
      .andWhere('order.created_at >= :startDate', { startDate })
      .andWhere('order.created_at <= :endDate', { endDate })
      .getRawOne()

    return Number(result?.totalSpending) || 0
  }

  /**
   * Get unique customer count for seller within date range
   */
  public async getUniqueCustomerCount(sellerId: number, filter: IDateRangeFilter): Promise<number> {
    // Validate date formats if provided
    if (filter.startDate && !this.validateDateFormat(filter.startDate)) {
      throw new Error('Invalid startDate format. Use yyyy-mm-dd')
    }
    if (filter.endDate && !this.validateDateFormat(filter.endDate)) {
      throw new Error('Invalid endDate format. Use yyyy-mm-dd')
    }

    const { startDate, endDate } = this.parseDateRange(filter)

    const result = await orderRepository
      .createQueryBuilder('order')
      .select('COUNT(DISTINCT order.buyer_id)', 'uniqueCustomers')
      .where('order.seller_id = :sellerId', { sellerId })
      .andWhere('order.created_at >= :startDate', { startDate })
      .andWhere('order.created_at <= :endDate', { endDate })
      .getRawOne()

    return Number(result?.uniqueCustomers) || 0
  }
}
