import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { SubmissionEntity } from './submission.entity'

@Entity('grades')
export class GradeEntity extends BaseEntity {
  @Column({ type: 'bigint' })
  submissionId: number

  @Column({ type: 'decimal', precision: 6, scale: 3 })
  score: number

  @Column({ type: 'json' })
  details: any

  @Column({ type: 'int' })
  durationMs: number

  @Column({ type: 'timestamp' })
  gradedAt: Date

  @ManyToOne(() => SubmissionEntity, (s) => s.grades)
  @JoinColumn({ name: 'submissionId' })
  submission: SubmissionEntity
}
