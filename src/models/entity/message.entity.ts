import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { ConversationEntity } from './conversation.entity'
import { QuestionEntity } from './question.entity'

@Entity('messages')
export class MessageEntity extends BaseEntity {
  @Column({ type: 'bigint' })
  conversationId: number

  @Column({ type: 'enum', enum: ['user', 'assistant', 'system'] })
  role: string

  @Column({ type: 'varchar' })
  content: string

  @Column({ type: 'json' })
  metaJson: any

  @ManyToOne(() => ConversationEntity, (conv) => conv.messages)
  @JoinColumn({ name: 'conversationId' })
  conversation: ConversationEntity

  @OneToMany(() => QuestionEntity, (q) => q.message)
  questions: QuestionEntity[]
}
