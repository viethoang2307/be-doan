import { ChatMessageEntity } from '@/models/entity/chatMessage.entity'
import { AppDataSource } from '@/repository/data-source'
import { Repository } from 'typeorm'

export const chatMessageRepository: Repository<ChatMessageEntity> =
  AppDataSource.getRepository(ChatMessageEntity)
