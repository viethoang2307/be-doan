import { PaymentLogEntity } from '@/models/entity/paymentLog.entity'
import { AppDataSource } from '../data-source'

export const paymentLogRepository = AppDataSource.getRepository(PaymentLogEntity)
