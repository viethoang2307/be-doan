import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { QueryRunEntity } from './queryRun.entity'
import { QuestionEntity } from './question.entity'

@Entity('queries')
export class QueryEntity extends BaseEntity {
  @Column({ type: 'bigint' })
  questionId: number

  @Column({ type: 'enum', enum: ['duckdb', 'postgres', 'mysql'] })
  engine: string

  @Column({ type: 'varchar' })
  sqlText: string

  @Column({ type: 'json' })
  cautionsJson: any

  @ManyToOne(() => QuestionEntity, (q) => q.queries)
  @JoinColumn({ name: 'questionId' })
  question: QuestionEntity

  @OneToMany(() => QueryRunEntity, (run) => run.query)
  runs: QueryRunEntity[]
}
