import { TagEntity } from '@/models/entity/tag.entity'
import { AppDataSource } from '@/repository/data-source'
import { Repository } from 'typeorm'
export const tagRepository: Repository<TagEntity> = AppDataSource.getRepository(TagEntity)

