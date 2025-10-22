import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { QueryRunEntity } from './queryRun.entity'
import { QuestionEntity } from './question.entity'

@Entity('charts')
export class ChartEntity extends BaseEntity {
  @Column({ type: 'bigint' })
  questionId: number

  @Column({ type: 'bigint', nullable: true })
  queryRunId: number

  @Column({ type: 'varchar', length: 200 })
  title: string

  @Column({ type: 'json' })
  vegaSpec: any

  @ManyToOne(() => QuestionEntity, (q) => q.charts)
  @JoinColumn({ name: 'questionId' })
  question: QuestionEntity

  @ManyToOne(() => QueryRunEntity, (qr) => qr.charts)
  @JoinColumn({ name: 'queryRunId' })
  queryRun: QueryRunEntity
}
