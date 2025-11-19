import { OrderEntity } from '@/models/entity/order.entity'
import { datasetRepository } from '@/repository/datasetRepo/dataset.repository'
import { orderRepository } from '@/repository/orderRepo/order.repository'
import { FILTER } from '@/utils/constants/Constant'
import { injectable } from 'tsyringe'
import { ICreateOrderRequest, IOrderFilter, IUpdateOrderRequest } from '../interfaces/order.interface'

@injectable()
export class OrderService {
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

    // Check if user already has an order for this dataset
    const existingOrder = await orderRepository.findOne({
      where: {
        buyer_id: user.id,
        dataset_id: request.datasetId
      }
    })

    if (existingOrder) {
      throw new Error('You already have an order for this dataset')
    }

    // Create order
    const newOrder = orderRepository.create({
      buyer_id: user.id,
      seller_id: dataset.user.id,
      dataset_id: request.datasetId,
      amount: dataset.price,
      status: 'PENDING',
      payment_method: request.paymentMethod || '',
      transfer_note: request.transferNote || '',
      qr_content: request.qrContent || ''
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

    const orders = await queryBuilder
      .orderBy('order.created_at', 'DESC')
      .skip(skip)
      .take(limit)
      .getMany()

    return { orders, total }
  }

  /**
   * Update order
   * Only buyer or seller can update their orders
   */
  public async updateOrder(
    orderId: number,
    userId: number,
    updateData: IUpdateOrderRequest
  ): Promise<OrderEntity> {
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

    // Update fields
    if (updateData.status !== undefined) {
      // Validate status values
      const validStatuses = ['PENDING', 'PAID', 'FAILED']
      if (!validStatuses.includes(updateData.status)) {
        throw new Error(`Invalid status. Must be one of: ${validStatuses.join(', ')}`)
      }
      order.status = updateData.status
    }

    if (updateData.paymentMethod !== undefined) {
      order.payment_method = updateData.paymentMethod
    }

    if (updateData.transferNote !== undefined) {
      order.transfer_note = updateData.transferNote
    }

    if (updateData.qrContent !== undefined) {
      order.qr_content = updateData.qrContent
    }

    if (updateData.paymentTime !== undefined) {
      order.payment_time = updateData.paymentTime
    }

    const updatedOrder = await orderRepository.save(order)

    // Reload with relations
    const finalOrder = await orderRepository.findOne({
      where: { id: updatedOrder.id },
      relations: ['buyer', 'seller', 'dataset', 'payment_logs']
    })

    return finalOrder || updatedOrder
  }
}

