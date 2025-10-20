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

export interface ChallengeRulesReportNotice {
  title: string
  description: string
  actionLabel?: string
  contactEmail?: string
  contactUrl?: string
}

export interface ChallengeRulesCompliance {
  checks?: Array<{ title: string; description: string; responsible?: string }>
  penalties?: Array<{ level: string; description: string; appliesTo?: string }>
  escalation?: { contact?: string; sla?: string }
}

export interface ChallengeRulesResourceLink {
  label: string
  href: string
}

export interface ChallengeRulesFaqItem {
  question: string
  answer: string
}

@Entity({ name: 'challenge_rules' })
export class ChallengeRules {
  @PrimaryColumn({ name: 'challenge_id', type: 'varchar', length: 120 })
  challengeId: string

  @ManyToOne(() => Challenge, (challenge) => challenge.rulesEntries, {
    onDelete: 'CASCADE'
  })
  @JoinColumn({ name: 'challenge_id', referencedColumnName: 'id' })
  challenge: Challenge

  @Column({ type: 'text', nullable: true })
  summary?: string | null

  @Column({ name: 'report_notice', type: 'jsonb', nullable: true })
  reportNotice?: ChallengeRulesReportNotice | null

  @Column({ name: 'participation_rules', type: 'jsonb', default: () => "'[]'::jsonb" })
  participationRules: string[]

  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  ethics: string[]

  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  commitments: Array<{ title: string; description: string }>

  @Column({ type: 'jsonb', nullable: true })
  compliance?: ChallengeRulesCompliance | null

  @Column({ type: 'jsonb', nullable: true })
  faq?: ChallengeRulesFaqItem[] | null

  @Column({ type: 'jsonb', nullable: true })
  resources?: ChallengeRulesResourceLink[] | null

  @Column({ type: 'text', nullable: true })
  version?: string | null

  @Column({ name: 'last_reviewed', type: 'text', nullable: true })
  lastReviewed?: string | null

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date
}
