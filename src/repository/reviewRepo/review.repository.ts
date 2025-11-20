import { ReviewEntity } from '@/models/entity/review.entity'
import { AppDataSource } from '@/repository/data-source'
import { Repository } from 'typeorm'

export const reviewRepository: Repository<ReviewEntity> = AppDataSource.getRepository(ReviewEntity)

