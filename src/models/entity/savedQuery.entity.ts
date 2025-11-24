import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { AnalysisSessionEntity } from './analysisSession.entity'
import { UserEntity } from './user.entity'

@Entity('saved_queries')
export class SavedQueryEntity extends BaseEntity {
  @ManyToOne(() => AnalysisSessionEntity, (s) => s.savedQueries)
  @JoinColumn({ name: 'session_id' })
  session: AnalysisSessionEntity

  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'user_id' })
  user: UserEntity

  @Column({ type: 'varchar', length: 255 })
  queryName: string

  @Column({ type: 'text' })
  sqlQuery: string

  @Column({ type: 'text', nullable: true })
  description?: string

  // Execution stats
  @Column({ type: 'timestamp', nullable: true })
  lastExecutedAt?: Date

  @Column({ type: 'int', default: 0 })
  executionCount: number

  @Column({ type: 'int', nullable: true })
  avgExecutionTimeMs?: number
}
