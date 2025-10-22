import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { QuestionEntity } from './question.entity'

@Entity('reports')
export class ReportEntity extends BaseEntity {
  @Column({ type: 'bigint' })
  questionId: number

  @Column()
  reportMd: string

  @ManyToOne(() => QuestionEntity, (q) => q.reports)
  @JoinColumn({ name: 'questionId' })
  question: QuestionEntity
}
