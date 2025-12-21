import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { AnalysisSessionEntity } from './analysisSession.entity'

@Entity('session_columns')
export class SessionColumnEntity extends BaseEntity {
  @ManyToOne(() => AnalysisSessionEntity, (s) => s.columns)
  @JoinColumn({ name: 'session_id' })
  session: AnalysisSessionEntity

  @Column({ type: 'varchar', length: 255 })
  columnName: string

  @Column({ type: 'varchar', length: 255, nullable: true })
  displayName?: string // Human-friendly name (e.g., "Mã khách hàng" for customer_id)

  @Column({ type: 'int' })
  columnIndex: number

  @Column({ type: 'varchar', length: 50 })
  dataType: string

  // Statistics
  @Column({ type: 'int', default: 0 })
  nullCount: number

  @Column({ type: 'float', default: 0 })
  nullPercentage: number

  @Column({ type: 'int', default: 0 })
  uniqueCount: number

  // Numeric stats (if applicable)
  @Column({ type: 'float', nullable: true })
  minValue?: number

  @Column({ type: 'float', nullable: true })
  maxValue?: number

  @Column({ type: 'float', nullable: true })
  meanValue?: number

  @Column({ type: 'float', nullable: true })
  medianValue?: number

  @Column({ type: 'float', nullable: true })
  stdDev?: number

  // String stats (if applicable)
  @Column({ type: 'int', nullable: true })
  minLength?: number

  @Column({ type: 'int', nullable: true })
  maxLength?: number

  @Column({ type: 'float', nullable: true })
  avgLength?: number

  // Sample values
  @Column({ type: 'jsonb', nullable: true })
  sampleValues?: any
}
