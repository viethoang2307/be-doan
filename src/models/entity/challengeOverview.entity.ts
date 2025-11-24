import { Challenge } from '@/models/entity/challenge.entity'
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn
} from 'typeorm'

export interface ChallengeEvaluationCriterion {
  title: string
  weight?: string
  description: string
}

@Entity({ name: 'challenge_overview' })
export class ChallengeOverview {
  @PrimaryColumn({ name: 'challenge_id', type: 'varchar', length: 120 })
  challengeId: string

  @ManyToOne(() => Challenge, (challenge) => challenge.overviewEntries, {
    onDelete: 'CASCADE'
  })
  @JoinColumn({ name: 'challenge_id', referencedColumnName: 'id' })
  challenge: Challenge

  @Column({ type: 'text' })
  summary: string

  @Column({ name: 'overview_paragraphs', type: 'text', default: '' })
  overviewParagraphs: string

  @Column({ name: 'description_paragraphs', type: 'text', default: '' })
  descriptionParagraphs: string

  @Column({ name: 'first_award', type: 'integer', default: 0 })
  firstAward: number

  @Column({ name: 'second_award', type: 'integer', default: 0 })
  secondAward: number

  @Column({ name: 'third_award', type: 'integer', default: 0 })
  thirdAward: number

  @Column({ name: 'start_date', type: 'text', nullable: true })
  startDate?: string | null

  @Column({ name: 'max_submissions', type: 'int', nullable: true })
  maxSubmissions?: number | null

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date
}
