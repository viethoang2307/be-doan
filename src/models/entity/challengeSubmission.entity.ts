import { Challenge } from '@/models/entity/challenge.entity'
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from 'typeorm'

export type ChallengeSubmissionStatus = 'success' | 'error'

@Entity({ name: 'challenge_submission' })
@Index('idx_challenge_submission_submission_id', ['submissionId'], { unique: true })
@Index('idx_challenge_submission_challenge', ['challengeId'])
export class ChallengeSubmission {
  @PrimaryGeneratedColumn()
  id: number

  @Column({ name: 'challenge_id', type: 'varchar', length: 120 })
  challengeId: string

  @Column({ name: 'submission_id', type: 'varchar', length: 120, unique: true })
  submissionId: string

  @Column({ type: 'text' })
  title: string

  @Column({ type: 'text' })
  status: ChallengeSubmissionStatus

  @Column({ type: 'text', nullable: true })
  score?: string | null

  @Column({ type: 'text', nullable: true })
  description?: string | null

  @Column({ name: 'file_paths', type: 'text', nullable: true })
  filePaths?: string | null

  @Column({ name: 'submitted_at', type: 'text' })
  submittedAt: string

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date

  @ManyToOne(() => Challenge, (challenge) => challenge.submissions, {
    onDelete: 'CASCADE'
  })
  @JoinColumn({ name: 'challenge_id', referencedColumnName: 'id' })
  challenge: Challenge
}
