import { OrderEntity } from '@/models/entity/order.entity'
import { AppDataSource } from '@/repository/data-source'
import { Repository } from 'typeorm'

export const orderRepository: Repository<OrderEntity> = AppDataSource.getRepository(OrderEntity)

