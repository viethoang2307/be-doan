import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { DatasetEntity } from './dataset.entity'
import { MessageEntity } from './message.entity'
import { OrgEntity } from './org.entity'
import { QuestionEntity } from './question.entity'
import { UserEntity } from './user.entity'

@Entity('conversations')
export class ConversationEntity extends BaseEntity {
  @Column({ type: 'bigint' })
  orgId: number

  @Column({ type: 'bigint', nullable: true })
  datasetId: number

  @Column({ type: 'varchar', length: 200 })
  title: string

  @Column({ type: 'bigint' })
  createdById: number

  @Column({ type: 'timestamp', nullable: true })
  lastActivity: Date

  @ManyToOne(() => OrgEntity)
  @JoinColumn({ name: 'orgId' })
  org: OrgEntity

  @ManyToOne(() => DatasetEntity)
  @JoinColumn({ name: 'datasetId' })
  dataset: DatasetEntity

  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'createdById' })
  createdBy: UserEntity

  @OneToMany(() => MessageEntity, (msg) => msg.conversation)
  messages: MessageEntity[]

  @OneToMany(() => QuestionEntity, (q) => q.conversation)
  questions: QuestionEntity[]
}
