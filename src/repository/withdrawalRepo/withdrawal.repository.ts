import { WithdrawalEntity } from '@/models/entity/withdrawal.entity'
import { AppDataSource } from '../data-source'

export const withdrawalRepository = AppDataSource.getRepository(WithdrawalEntity)
