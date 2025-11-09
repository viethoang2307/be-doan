import { UserEntity } from '@/models/entity/user.entity'
import { AppDataSource } from '@/repository/data-source'
import { Repository } from 'typeorm'

export const userRepository: Repository<any> = AppDataSource.getRepository(UserEntity)

export const getUserRepository = (): Repository<UserEntity> => {
  if (!AppDataSource.isInitialized) {
    throw new Error('Data source has not been initialized')
  }

  return AppDataSource.getRepository(UserEntity)
}
