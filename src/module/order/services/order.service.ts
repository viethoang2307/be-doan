import { DatasetEntity } from '@/models/entity/dataset.entity'
import { OrderEntity } from '@/models/entity/order.entity'
import { UserEntity } from '@/models/entity/user.entity'
import { UserService } from '@/module/auth/services/user.service'
import { IGetPaymentInfoResponse } from '@/module/payos/interfaces'
import { PayOSClientService } from '@/module/payos/services/payos-client.service'
import { datasetRepository } from '@/repository/datasetRepo/dataset.repository'
import { orderRepository } from '@/repository/orderRepo/order.repository'
import { paymentLogRepository } from '@/repository/paymentLogRepo/paymentLog.repository'
import { paymentTransactionRepository } from '@/repository/paymentTransactionRepo/paymentTransaction.repository'
import { FILTER } from '@/utils/constants/Constant'
import { inject, injectable } from 'tsyringe'
import {
  ICheckPaymentResponse,
  ICreateOrderRequest,
  ICreateOrderResponse,
  IDateRangeFilter,
  IOrderFilter,
  ISellerOrderItem,
  IUpdateOrderRequest
} from '../interfaces/order.interface'

@injectable()
export class OrderService {
  constructor(
    @inject(PayOSClientService) private payosClient: PayOSClientService,
    @inject(UserService) private userService: UserService
  ) {}

  public async getDatasetById(datasetId: number): Promise<DatasetEntity | null> {
    return await datasetRepository
      .createQueryBuilder('dataset')
      .leftJoinAndSelect('dataset.user', 'user')
      .where('dataset.id = :datasetId', { datasetId })
      .getOne()
  }
  public async getOrder(dataset: DatasetEntity, buyer: UserEntity): Promise<OrderEntity | null> {
    return await orderRepository
      .createQueryBuilder('order')
      .leftJoinAndSelect('order.dataset', 'dataset')
      .leftJoin('order.buyer', 'user')
      .where('dataset.id = :datasetId', { datasetId: dataset.id })
      .andWhere('order.buyer = :buyerId', { buyerId: buyer.id })
      .andWhere('order.status = :status', { status: 'PAID' })
      .getOne()
  }
  public async createOrder(request: ICreateOrderRequest): Promise<ICreateOrderResponse> {
    const user = request.user
    if (!user || !user.id) {
      throw new Error('User is required to create an order')
    }

    const dataset = await this.getDatasetById(request.datasetId)

    if (!dataset) {
      throw new Error('Dataset not found')
    }

    if (dataset.user.id === user.id) {
      throw new Error('You cannot purchase your own dataset')
    }

    if (dataset.visibility !== 'public') {
      throw new Error('Dataset is not available for purchase')
    }
    if (!dataset.price || dataset.price <= 0) {
      throw new Error('Dataset price is invalid')
    }

    // Order ton tai
    const buyer = await this.userService.getUserOrThrow(user.id)
    const existingOrder = await this.getOrder(dataset, buyer)

    if (existingOrder) {
      throw new Error('You already have a paid order for this dataset')
    }

    const orderCode = this.generateOrderCode()
    const amount = Math.round(dataset.price)
    const description = `Mua dataset #${dataset.id}`.substring(0, 25)

    let paymentLink = ''
    let qrContent = ''

    try {
      const paymentResponse = await this.payosClient.createPaymentLink({
        orderCode,
        amount,
        description,
        buyerName: user.displayName || user.email,
        buyerEmail: user.email || undefined,
        returnUrl: process.env.PAYOS_RETURN_URL,
        cancelUrl: process.env.PAYOS_CANCEL_URL,
        items: [
          {
            name: dataset.name.substring(0, 50),
            quantity: 1,
            price: amount
          }
        ]
      })

      paymentLink = paymentResponse.data.checkoutUrl
      qrContent = paymentResponse.data.qrCode
    } catch (error) {
      throw new Error('Failed to create payment link. Please try again later.')
    }

    const newOrder = orderRepository.create({
      buyer: buyer,
      dataset: dataset,
      status: 'PENDING_PAYMENT'
    })
    const savedOrder = await orderRepository.save(newOrder)

    const expiredAt = new Date(Date.now() + 15 * 60 * 1000) // 15 minutes
    const transaction = paymentTransactionRepository.create({
      order_id: savedOrder.id,
      order_code: orderCode,
      amount: dataset.price,
      status: 'PENDING',
      payment_link: paymentLink,
      qr_content: qrContent,
      description,
      payment_gateway: 'PAYOS',
      expired_at: expiredAt
    })
    const savedTransaction = await paymentTransactionRepository.save(transaction)

    return {
      order: savedOrder,
      paymentTransaction: savedTransaction
    }
  }

  // check payment
  public async checkPaymentStatus(orderId: number, userId: number): Promise<ICheckPaymentResponse> {
    const user = await this.userService.getUserOrThrow({ id: userId })
    const order = await orderRepository
      .createQueryBuilder('order')
      .leftJoinAndSelect('order.buyer', 'buyer')
      .where('order.id = :orderId', { orderId })
      .getOne()

    if (!order) {
      throw new Error('Order not found')
    }

    if (order.buyer.id !== user.id) {
      throw new Error('You do not have permission to check this order')
    }

    if (order.status === 'PAID') {
      return {
        order
      }
    }
    const pendingTransaction = await paymentTransactionRepository
      .createQueryBuilder('payment_transactions')
      .leftJoinAndSelect('payment_transactions.order', 'order')
      .where('payment_transactions.order_id = :orderId', { orderId })
      .andWhere('payment_transactions.status = :status', { status: 'PENDING' })
      .orderBy('payment_transactions.createdAt', 'DESC')
      .getOne()
    if (!pendingTransaction) {
      throw new Error('No pending payment transaction found for this order')
    }
    // Check with PayOS
    try {
      const paymentInfo: IGetPaymentInfoResponse = await this.payosClient.getPaymentInfo({
        orderCode: pendingTransaction.order_code
      })

      if (paymentInfo.data.status === 'PAID') {
        const now = new Date()

        // Update transaction
        pendingTransaction.status = 'PAID'
        pendingTransaction.paid_at = now
        await paymentTransactionRepository.save(pendingTransaction)

        order.status = 'PAID'
        await orderRepository.save(order)

        // Create payment log
        if (paymentInfo.data.transactions && paymentInfo.data.transactions.length > 0) {
          const txn = paymentInfo.data.transactions[0]

          const existingLog = await paymentLogRepository.findOne({
            where: { transaction_id: txn.reference }
          })

          if (!existingLog) {
            const paymentLog = paymentLogRepository.create({
              order: order,
              status: 'PAID',
              transaction_id: txn.reference,
              bank_code: txn.counterAccountBankId || 'UNKNOWN',
              bank_account_number: txn.counterAccountNumber,
              bank_account_name: txn.counterAccountName,
              amount: txn.amount,
              sender_amount: txn.amount,
              description: txn.description,
              callback_type: 'API_CHECK',
              raw_payload: JSON.stringify(paymentInfo)
            })
            await paymentLogRepository.save(paymentLog)
          }
        }
      }
      if (paymentInfo.data.status === 'CANCELLED' || paymentInfo.data.status === 'EXPIRED') {
        pendingTransaction.status = paymentInfo.data.status
        order.status = 'CANCELLED'
        await orderRepository.save(order)
        await paymentTransactionRepository.save(pendingTransaction)
      }
      return {
        order
      }
    } catch (error) {
      console.error('[OrderService] Error checking payment:', error)
      throw new Error('Failed to check payment status')
    }
  }

  public async cancelOrder(
    orderId: number,
    userId: number,
    reason?: string
  ): Promise<{
    orderId: number
    cancelled: boolean
    message: string
  }> {
    const user = await this.userService.getUserOrThrow({ id: userId })
    const order = await orderRepository
      .createQueryBuilder('order')
      .leftJoinAndSelect('order.buyer', 'buyer')
      .where('buyer.id = :userId', { userId: user.id })
      .where('order.id = :orderId', { orderId })
      .getOne()

    if (!order) {
      throw new Error('Order not found')
    }

    if (order.status === 'PAID') {
      throw new Error('Cannot cancel a paid order')
    }

    if (order.status === 'CANCELLED') {
      throw new Error('Order is already cancelled')
    }

    const transaction = await paymentTransactionRepository
      .createQueryBuilder('payment_transactions')
      .leftJoinAndSelect('payment_transactions.order', 'order')
      .where('payment_transactions.order_id = :orderId', { orderId })
      .andWhere('payment_transactions.status = :status', { status: 'PENDING' })
      .orderBy('payment_transactions.createdAt', 'DESC')
      .getOne()

    if (transaction) {
      try {
        await this.payosClient.cancelPayment({
          orderCode: transaction.order_code,
          cancellationReason: reason || 'User cancelled'
        })
      } catch (error) {
        console.error('[OrderService] Error cancelling on PayOS:', error)
      }

      transaction.status = 'CANCELLED'
      transaction.cancellation_reason = reason || 'User cancelled'
      await paymentTransactionRepository.save(transaction)
    }

    order.status = 'CANCELLED'
    await orderRepository.save(order)

    return {
      orderId: order.id,
      cancelled: true,
      message: 'Order cancelled successfully'
    }
  }

  private generateOrderCode(): string {
    const timestamp = Date.now()
    const random = Math.floor(Math.random() * 1000)
    return `${timestamp}${random}`.slice(-12)
  }

  public async getOrderById(id: number, userId?: number): Promise<OrderEntity | null> {
    const order = await orderRepository.findOne({
      where: { id },
      relations: ['buyer', 'seller', 'dataset', 'payment_transactions', 'payment_logs']
    })

    if (order && userId) {
      if (order.buyer.id !== userId && order.seller.id !== userId) {
        throw new Error('You do not have permission to view this order')
      }
    }

    return order
  }

  public async getOrders(filter: IOrderFilter, userId?: number): Promise<{ orders: OrderEntity[]; total: number }> {
    const page = filter.page || FILTER.FILTER.PAGE
    const limit = filter.limit || FILTER.FILTER.LIMIT
    const skip = (page - 1) * limit

    const queryBuilder = orderRepository
      .createQueryBuilder('order')
      .leftJoinAndSelect('order.buyer', 'buyer')
      .leftJoinAndSelect('order.seller', 'seller')
      .leftJoinAndSelect('order.dataset', 'dataset')
      .leftJoinAndSelect('order.payment_transactions', 'transactions')

    if (userId) {
      queryBuilder.andWhere('(buyer.id = :userId OR seller.id = :userId)', { userId })
    }

    if (filter.buyerId) {
      queryBuilder.andWhere('buyer.id = :buyerId', { buyerId: filter.buyerId })
    }

    if (filter.sellerId) {
      queryBuilder.andWhere('seller.id = :sellerId', { sellerId: filter.sellerId })
    }

    if (filter.datasetId) {
      queryBuilder.andWhere('dataset.id = :datasetId', { datasetId: filter.datasetId })
    }

    if (filter.status) {
      queryBuilder.andWhere('order.status = :status', { status: filter.status })
    }

    const total = await queryBuilder.getCount()
    const orders = await queryBuilder.orderBy('order.createdAt', 'DESC').skip(skip).take(limit).getMany()

    return { orders, total }
  }

  /**
   * Update order status
   */
  public async updateOrder(orderId: number, userId: number, updateData: IUpdateOrderRequest): Promise<OrderEntity> {
    const order = await orderRepository.findOne({
      where: { id: orderId },
      relations: ['buyer', 'seller']
    })

    if (!order) {
      throw new Error('Order not found')
    }

    if (order.buyer.id !== userId && order.seller.id !== userId) {
      throw new Error('You can only update your own orders')
    }

    const validStatuses = ['PENDING_PAYMENT', 'PAID', 'CANCELLED']
    if (!validStatuses.includes(updateData.status)) {
      throw new Error(`Invalid status. Must be one of: ${validStatuses.join(', ')}`)
    }

    order.status = updateData.status

    const updatedOrder = await orderRepository.save(order)
    return (
      (await orderRepository.findOne({
        where: { id: updatedOrder.id },
        relations: ['buyer', 'seller', 'dataset', 'payment_transactions']
      })) || updatedOrder
    )
  }

  // ============REVENUE ============

  private parseDateRange(filter: IDateRangeFilter): { startDate: Date; endDate: Date } {
    const today = new Date()
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0, 0)
    const todayEnd = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59, 999)

    let startDate: Date
    let endDate: Date

    if (filter.startDate && !filter.endDate) {
      const [year, month, day] = filter.startDate.split('-').map(Number)
      startDate = new Date(year, month - 1, day, 0, 0, 0, 0)
      endDate = todayEnd
    } else if (!filter.startDate && filter.endDate) {
      startDate = todayStart
      const [year, month, day] = filter.endDate.split('-').map(Number)
      endDate = new Date(year, month - 1, day, 23, 59, 59, 999)
    } else if (filter.startDate && filter.endDate) {
      const [startYear, startMonth, startDay] = filter.startDate.split('-').map(Number)
      startDate = new Date(startYear, startMonth - 1, startDay, 0, 0, 0, 0)
      const [endYear, endMonth, endDay] = filter.endDate.split('-').map(Number)
      endDate = new Date(endYear, endMonth - 1, endDay, 23, 59, 59, 999)
    } else {
      startDate = todayStart
      endDate = todayEnd
    }

    return { startDate, endDate }
  }

  private validateDateFormat(dateStr: string): boolean {
    const regex = /^\d{4}-\d{2}-\d{2}$/
    if (!regex.test(dateStr)) return false
    const [year, month, day] = dateStr.split('-').map(Number)
    const date = new Date(year, month - 1, day)
    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
  }

  public async getOrdersByRange(
    sellerId: number,
    filter: IDateRangeFilter
  ): Promise<{ orders: ISellerOrderItem[]; total: number }> {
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
      .where('dataset.user.id= :sellerId', { sellerId })
      .andWhere('order.createdAt >= :startDate', { startDate })
      .andWhere('order.createdAt <= :endDate', { endDate })
      .andWhere('order.status = :status', { status: 'PAID' })

    const total = await queryBuilder.getCount()
    const orders = await queryBuilder.orderBy('order.createdAt', 'DESC').skip(skip).take(limit).getMany()

    const orderItems: ISellerOrderItem[] = orders.map((order) => {
      return {
        date: order.createdAt,
        orderCode: `ORD-${order.id}`,
        buyerName: order.buyer?.displayName || order.buyer?.email || 'Unknown Buyer',
        datasetName: order.dataset?.name || 'Unknown Dataset',
        amount: order.dataset.price || 0,
        status: order.status
      }
    })

    return { orders: orderItems, total }
  }

  public async getTotalRevenue(sellerId: number, filter: IDateRangeFilter): Promise<number> {
    if (filter.startDate && !this.validateDateFormat(filter.startDate)) {
      throw new Error('Invalid startDate format. Use yyyy-mm-dd')
    }
    if (filter.endDate && !this.validateDateFormat(filter.endDate)) {
      throw new Error('Invalid endDate format. Use yyyy-mm-dd')
    }

    const { startDate, endDate } = this.parseDateRange(filter)

    const result = await orderRepository
      .createQueryBuilder('order')
      .leftJoin('order.dataset', 'dataset')
      .select('SUM(dataset.price)', 'totalRevenue')
      .where('dataset.user.id= :sellerId', { sellerId })
      .andWhere('order.status = :status', { status: 'PAID' })
      .andWhere('order.createdAt >= :startDate', { startDate })
      .andWhere('order.createdAt <= :endDate', { endDate })
      .getRawOne()

    return Number(result?.totalRevenue) || 0
  }

  public async getTotalOrders(
    sellerId: number,
    filter: IDateRangeFilter
  ): Promise<{ totalOrders: number; successfulOrders: number }> {
    if (filter.startDate && !this.validateDateFormat(filter.startDate)) {
      throw new Error('Invalid startDate format. Use yyyy-mm-dd')
    }
    if (filter.endDate && !this.validateDateFormat(filter.endDate)) {
      throw new Error('Invalid endDate format. Use yyyy-mm-dd')
    }

    const { startDate, endDate } = this.parseDateRange(filter)

    const totalOrders = await orderRepository
      .createQueryBuilder('order')
      .leftJoin('order.dataset', 'dataset')
      .where('dataset.user.id= :sellerId', { sellerId })
      .andWhere('order.createdAt >= :startDate', { startDate })
      .andWhere('order.createdAt <= :endDate', { endDate })
      .getCount()

    const successfulOrders = await orderRepository
      .createQueryBuilder('order')
      .leftJoin('order.dataset', 'dataset')
      .where('dataset.user.id= :sellerId', { sellerId })
      .andWhere('order.status = :status', { status: 'PAID' })
      .andWhere('order.createdAt >= :startDate', { startDate })
      .andWhere('order.createdAt <= :endDate', { endDate })
      .getCount()

    return { totalOrders, successfulOrders }
  }

  public async getBuyerSuccessfulOrdersCount(buyerId: number, filter: IDateRangeFilter): Promise<number> {
    if (filter.startDate && !this.validateDateFormat(filter.startDate)) {
      throw new Error('Invalid startDate format. Use yyyy-mm-dd')
    }
    if (filter.endDate && !this.validateDateFormat(filter.endDate)) {
      throw new Error('Invalid endDate format. Use yyyy-mm-dd')
    }

    const { startDate, endDate } = this.parseDateRange(filter)

    return await orderRepository
      .createQueryBuilder('order')
      .leftJoin('order.buyer', 'buyer')
      .where('buyer.id = :buyerId', { buyerId })
      .andWhere('order.status = :status', { status: 'PAID' })
      .andWhere('order.createdAt >= :startDate', { startDate })
      .andWhere('order.createdAt <= :endDate', { endDate })
      .getCount()
  }

  public async getTotalSpending(buyerId: number, filter: IDateRangeFilter): Promise<number> {
    if (filter.startDate && !this.validateDateFormat(filter.startDate)) {
      throw new Error('Invalid startDate format. Use yyyy-mm-dd')
    }
    if (filter.endDate && !this.validateDateFormat(filter.endDate)) {
      throw new Error('Invalid endDate format. Use yyyy-mm-dd')
    }

    const { startDate, endDate } = this.parseDateRange(filter)

    const result = await orderRepository
      .createQueryBuilder('order')
      .leftJoin('order.buyer', 'buyer')
      .leftJoin('order.payment_transactions', 'transactions')
      .select('SUM(transactions.amount)', 'totalSpending')
      .where('buyer.id = :buyerId', { buyerId })
      .andWhere('order.status = :status', { status: 'PAID' })
      .andWhere('order.createdAt >= :startDate', { startDate })
      .andWhere('order.createdAt <= :endDate', { endDate })
      .getRawOne()

    return Number(result?.totalSpending) || 0
  }

  public async getUniqueCustomerCount(sellerId: number, filter: IDateRangeFilter): Promise<number> {
    if (filter.startDate && !this.validateDateFormat(filter.startDate)) {
      throw new Error('Invalid startDate format. Use yyyy-mm-dd')
    }
    if (filter.endDate && !this.validateDateFormat(filter.endDate)) {
      throw new Error('Invalid endDate format. Use yyyy-mm-dd')
    }

    const { startDate, endDate } = this.parseDateRange(filter)

    const result = await orderRepository
      .createQueryBuilder('order')
      .leftJoin('order.seller', 'seller')
      .leftJoin('order.buyer', 'buyer')
      .select('COUNT(DISTINCT buyer.id)', 'uniqueCustomers')
      .where('seller.id = :sellerId', { sellerId })
      .andWhere('order.createdAt >= :startDate', { startDate })
      .andWhere('order.createdAt <= :endDate', { endDate })
      .getRawOne()

    return Number(result?.uniqueCustomers) || 0
  }
}
