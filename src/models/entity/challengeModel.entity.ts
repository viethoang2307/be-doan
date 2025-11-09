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

export interface ChallengeModelTab {
  value: string
  label: string
}

export interface ChallengeModelAction {
  type: string
  label: string
}

export interface ChallengeModelPrimaryButtons {
  create?: string
  filters?: string
}

export interface ChallengeModelItem {
  id: string
  name: string
  owner: string
  framework: string
  updatedAt: string
  usage: string
  visibility: string | string[]
  avatarUrl?: string | null
  pinned?: boolean
  filePath?: string | null
  fileName?: string | null
}

@Entity({ name: 'challenge_model' })
export class ChallengeModelMeta {
  @PrimaryColumn({ name: 'challenge_id', type: 'varchar', length: 120 })
  challengeId: string

  @ManyToOne(() => Challenge, (challenge) => challenge.modelEntries, {
    onDelete: 'CASCADE'
  })
  @JoinColumn({ name: 'challenge_id', referencedColumnName: 'id' })
  challenge: Challenge

  @Column({ type: 'text', nullable: true })
  description?: string | null

  @Column({ name: 'search_placeholder', type: 'text', nullable: true })
  searchPlaceholder?: string | null

  @Column({ name: 'primary_buttons', type: 'jsonb', nullable: true })
  primaryButtons?: ChallengeModelPrimaryButtons | null

  @Column({ name: 'tabs', type: 'jsonb', default: () => "'[]'::jsonb" })
  tabs: ChallengeModelTab[]

  @Column({ name: 'actions', type: 'jsonb', default: () => "'[]'::jsonb" })
  actions: ChallengeModelAction[]

  @Column({ name: 'modal_title', type: 'text', nullable: true })
  modalTitle?: string | null

  @Column({ name: 'modal_description', type: 'text', nullable: true })
  modalDescription?: string | null

  @Column({ name: 'models', type: 'jsonb', default: () => "'[]'::jsonb" })
  models: ChallengeModelItem[]

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date
}
