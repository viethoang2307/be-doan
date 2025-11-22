import { WalletEntity } from '@/models/entity/wallet.entity'
import { AppDataSource } from '../data-source'

export const walletRepository = AppDataSource.getRepository(WalletEntity)
