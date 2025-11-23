import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { DatasetEntity } from './dataset.entity'
import { UserEntity } from './user.entity'

@Entity('analysis_sessions')
export class AnalysisSessionEntity extends BaseEntity {
  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'user_id' })
  user: UserEntity

  @ManyToOne(() => DatasetEntity)
  @JoinColumn({ name: 'dataset_id' })
  dataset: DatasetEntity

  @Column({ type: 'varchar', length: 255 })
  sessionName: string

  @Column({
    type: 'enum',
    enum: ['initializing', 'ready', 'analyzing', 'error', 'closed'],
    default: 'initializing'
  })
  status: 'initializing' | 'ready' | 'analyzing' | 'error' | 'closed'

  // DuckDB metadata
  @Column({ type: 'varchar', length: 255, unique: true })
  duckdbTableName: string

  @Column({ type: 'varchar', length: 255, nullable: true })
  duckdbCleanedTable?: string

  // Dataset statistics (cached)
  @Column({ type: 'int', default: 0 })
  totalRows: number

  @Column({ type: 'int', default: 0 })
  totalColumns: number

  @Column({ type: 'bigint', nullable: true })
  fileSizeBytes?: number

  @Column({ type: 'timestamp', nullable: true })
  dataLoadedAt?: Date

  // Cleaning state
  @Column({ type: 'boolean', default: false })
  isCleaned: boolean

  @Column({ type: 'jsonb', nullable: true })
  cleaningOptions?: any

  @Column({ type: 'timestamp', nullable: true })
  cleanedAt?: Date

  @Column({ type: 'timestamp', nullable: true })
  lastActivityAt?: Date

  // Relations (lazy loading to avoid circular dependencies)
  @OneToMany('SessionColumnEntity', 'session')
  columns: Promise<any[]>

  @OneToMany('ChatMessageEntity', 'session')
  messages: Promise<any[]>

  @OneToMany('AnalysisInsightEntity', 'session')
  insights: Promise<any[]>

  @OneToMany('AnalysisReportEntity', 'session')
  reports: Promise<any[]>

  @OneToMany('SavedQueryEntity', 'session')
  savedQueries: Promise<any[]>
}
