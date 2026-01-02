import { PaymentTransactionEntity } from '@/models/entity/paymentTransaction.entity'
import { AppDataSource } from '../data-source'

export const paymentTransactionRepository = AppDataSource.getRepository(PaymentTransactionEntity)
