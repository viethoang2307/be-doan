import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { ChartEntity } from './chart.entity'
import { QueryEntity } from './query.entity'

@Entity('query_runs')
export class QueryRunEntity extends BaseEntity {
  @Column({ type: 'bigint' })
  queryId: number

  @Column({ type: 'enum', enum: ['ok', 'error'] })
  status: string

  @Column({ type: 'int' })
  rowCount: number

  @Column({ type: 'int' })
  durationMs: number

  @Column()
  truncated: boolean

  @Column({ type: 'text' })
  errorMessage: string

  @Column({ type: 'json' })
  resultRef: any

  @ManyToOne(() => QueryEntity, (q) => q.runs)
  @JoinColumn({ name: 'queryId' })
  query: QueryEntity

  @OneToMany(() => ChartEntity, (chart) => chart.queryRun)
  charts: ChartEntity[]
}
