import { BankAccountEntity } from '@/models/entity/bank-account.entity'
import { AppDataSource } from '../data-source'

export const bankAccountRepository = AppDataSource.getRepository(BankAccountEntity)
