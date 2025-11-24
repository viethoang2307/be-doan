import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { AnalysisSessionEntity } from './analysisSession.entity'

@Entity('analysis_reports')
export class AnalysisReportEntity extends BaseEntity {
  @ManyToOne(() => AnalysisSessionEntity, (s) => s.reports)
  @JoinColumn({ name: 'session_id' })
  session: AnalysisSessionEntity

  @Column({
    type: 'enum',
    enum: ['summary', 'detailed', 'custom']
  })
  reportType: 'summary' | 'detailed' | 'custom'

  @Column({ type: 'varchar', length: 255 })
  title: string

  // Report content
  @Column({ type: 'jsonb' })
  sections: any

  // Export options
  @Column({
    type: 'enum',
    enum: ['json', 'pdf', 'html'],
    default: 'json'
  })
  format: 'json' | 'pdf' | 'html'

  @Column({ type: 'varchar', length: 1024, nullable: true })
  fileUrl?: string

  @Column({ type: 'timestamp' })
  generatedAt: Date
}
