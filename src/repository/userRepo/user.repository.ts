import { UserEntity } from '@/models/entity/user.entity'
import { AppDataSource } from '@/repository/data-source'
import { Repository } from 'typeorm'
export const userRepository: Repository<any> = AppDataSource.getRepository(UserEntity)
