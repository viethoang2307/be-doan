import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { ChartEntity } from './chart.entity'
import { ConversationEntity } from './conversation.entity'
import { MessageEntity } from './message.entity'
import { PlanEntity } from './plan.entity'
import { QueryEntity } from './query.entity'
import { QuestionLinkEntity } from './questionLink.entity'
import { ReportEntity } from './report.entity'

@Entity('questions')
export class QuestionEntity extends BaseEntity {
  @Column({ type: 'bigint' })
  conversationId: number

  @Column({ type: 'bigint' })
  messageId: number

  @Column({ type: 'int' })
  qIndex: number

  @Column({ type: 'text' })
  text: string

  @Column({ type: 'enum', enum: ['planned', 'running', 'done', 'error'] })
  status: string

  @Column({ type: 'enum', enum: ['table', 'chart', 'report'] })
  answerType: string

  @Column({ type: 'json' })
  dependsOnJson: any

  @ManyToOne(() => ConversationEntity, (conv) => conv.questions)
  @JoinColumn({ name: 'conversationId' })
  conversation: ConversationEntity

  @ManyToOne(() => MessageEntity, (msg) => msg.questions)
  @JoinColumn({ name: 'messageId' })
  message: MessageEntity

  @OneToMany(() => PlanEntity, (plan) => plan.question)
  plans: PlanEntity[]

  @OneToMany(() => QueryEntity, (q) => q.question)
  queries: QueryEntity[]

  @OneToMany(() => ChartEntity, (chart) => chart.question)
  charts: ChartEntity[]

  @OneToMany(() => ReportEntity, (report) => report.question)
  reports: ReportEntity[]

  @OneToMany(() => QuestionLinkEntity, (link) => link.srcQuestion)
  linksSrc: QuestionLinkEntity[]

  @OneToMany(() => QuestionLinkEntity, (link) => link.dstQuestion)
  linksDst: QuestionLinkEntity[]
}
