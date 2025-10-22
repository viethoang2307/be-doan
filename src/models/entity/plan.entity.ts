import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { QuestionEntity } from './question.entity'

@Entity('plans')
export class PlanEntity extends BaseEntity {
  @Column({ type: 'bigint' })
  questionId: number

  @Column({ type: 'json' })
  planJson: any

  @ManyToOne(() => QuestionEntity, (q) => q.plans)
  @JoinColumn({ name: 'questionId' })
  question: QuestionEntity
}
