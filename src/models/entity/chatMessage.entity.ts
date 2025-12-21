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

  // Query metadata (matching FE format)
  @Column({ type: 'text', nullable: true })
  answer?: string // Text response for user

  @Column({ type: 'jsonb', nullable: true })
  data?: any // Query results array

  @Column({ type: 'text', nullable: true })
  sql?: string // SQL query

  @Column({ type: 'int', nullable: true })
  executionTime?: number // Execution time in ms

  // Chart metadata (matching FE format)
  @Column({ type: 'jsonb', nullable: true })
  chart?: any // { type, title, description, xAxis, yAxis }

  // Additional metadata for strategic analysis
  @Column({ type: 'jsonb', nullable: true })
  metadata?: any // { isStrategicAnalysis, queryCount, confidence, recommendations }
}
