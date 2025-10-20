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

export interface ChallengeCodeTab {
  value: string
  label: string
}

export interface ChallengeCodeAction {
  type: string
  label: string
}

export interface ChallengeCodePrimaryButtons {
  newNotebook?: string
  filters?: string
}

@Entity({ name: 'challenge_code' })
export class ChallengeCodeMeta {
  @PrimaryColumn({ name: 'challenge_id', type: 'varchar', length: 120 })
  challengeId: string

  @ManyToOne(() => Challenge, (challenge) => challenge.codeEntries, {
    onDelete: 'CASCADE'
  })
  @JoinColumn({ name: 'challenge_id', referencedColumnName: 'id' })
  challenge: Challenge

  @Column({ type: 'text', nullable: true })
  description?: string | null

  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  tabs: ChallengeCodeTab[]

  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  actions: ChallengeCodeAction[]

  @Column({ name: 'primary_buttons', type: 'jsonb', nullable: true })
  primaryButtons?: ChallengeCodePrimaryButtons | null

  @Column({ name: 'modal_title', type: 'text', nullable: true })
  modalTitle?: string | null

  @Column({ name: 'modal_description', type: 'text', nullable: true })
  modalDescription?: string | null

  @Column({ name: 'search_placeholder', type: 'text', nullable: true })
  searchPlaceholder?: string | null

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date
}
