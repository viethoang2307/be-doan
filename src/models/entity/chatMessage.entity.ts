import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { AnalysisSessionEntity } from './analysisSession.entity'

@Entity('chat_messages')
export class ChatMessageEntity extends BaseEntity {
  @ManyToOne(() => AnalysisSessionEntity, (s) => s.messages)
  @JoinColumn({ name: 'session_id' })
  session: AnalysisSessionEntity

  @Column({
    type: 'enum',
    enum: ['user', 'assistant', 'system']
  })
  role: 'user' | 'assistant' | 'system'

  @Column({ type: 'text' })
  content: string

  // Query metadata
  @Column({ type: 'text', nullable: true })
  sqlQuery?: string

  @Column({ type: 'jsonb', nullable: true })
  queryResultPreview?: any

  @Column({ type: 'int', nullable: true })
  queryResultCount?: number

  @Column({ type: 'int', nullable: true })
  executionTimeMs?: number

  // Visualization data
  @Column({ type: 'varchar', length: 50, nullable: true })
  chartType?: string

  @Column({ type: 'jsonb', nullable: true })
  chartData?: any

  @Column({ type: 'jsonb', nullable: true })
  chartConfig?: any
}
