import { FollowerEntity } from '@/models/entity/follower.entity'
import { AppDataSource } from '@/repository/data-source'
import { Repository } from 'typeorm'

export const followerRepository: Repository<FollowerEntity> = AppDataSource.getRepository(FollowerEntity)

export const getFollowerRepository = (): Repository<FollowerEntity> => {
  if (!AppDataSource.isInitialized) {
    throw new Error('Data source has not been initialized')
  }

  return AppDataSource.getRepository(FollowerEntity)
}

