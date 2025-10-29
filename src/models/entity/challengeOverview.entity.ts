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

export interface ChallengeVerificationInfo {
  required: boolean
  message: string
  cta: string
}

export interface ChallengeEvaluationCriterion {
  title: string
  weight?: string
  description: string
}

export interface ChallengeAwards {
  first: number
  second: number
  third: number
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
  tagline: string

  @Column({ type: 'text' })
  summary: string

  @Column({ name: 'overview_paragraphs', type: 'jsonb', default: () => "'[]'::jsonb" })
  overviewParagraphs: string[]

  @Column({ name: 'description_paragraphs', type: 'jsonb', default: () => "'[]'::jsonb" })
  descriptionParagraphs: string[]

  @Column({ name: 'evaluation_criteria', type: 'jsonb', default: () => "'[]'::jsonb" })
  evaluationCriteria: ChallengeEvaluationCriterion[]

  @Column({ type: 'jsonb', default: () => "'{\"first\":0,\"second\":0,\"third\":0}'::jsonb" })
  awards: ChallengeAwards

  @Column({ type: 'jsonb', nullable: true })
  verification?: ChallengeVerificationInfo | null

  @Column({ type: 'text', nullable: true })
  host?: string | null

  @Column({ name: 'prize_pool', type: 'text', nullable: true })
  prizePool?: string | null

  @Column({ name: 'start_date', type: 'text', nullable: true })
  startDate?: string | null

  @Column({ name: 'close_date', type: 'text', nullable: true })
  closeDate?: string | null

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date
}
