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

export interface ChallengeDataFile {
  name: string
  description: string
}

export interface ChallengeDataField {
  name: string
  description: string
}

export interface ChallengeDataExplorerFile {
  name: string
  type: string
  size: string
}

export interface ChallengeDataSummaryItem {
  label: string
  value: string
}

export interface ChallengeDataMetadataItem {
  label: string
  value: string
  href?: string
}

export interface ChallengeDataBanner {
  title: string
  description: string
  buttonLabel: string
}

export interface ChallengeDataActions {
  joinLabel?: string
  downloadAllLabel?: string
}

@Entity({ name: 'challenge_data' })
export class ChallengeData {
  @PrimaryColumn({ name: 'challenge_id', type: 'varchar', length: 120 })
  challengeId: string

  @ManyToOne(() => Challenge, (challenge) => challenge.dataEntries, {
    onDelete: 'CASCADE'
  })
  @JoinColumn({ name: 'challenge_id', referencedColumnName: 'id' })
  challenge: Challenge

  @Column({ name: 'dataset_description', type: 'text', nullable: true })
  datasetDescription?: string | null

  @Column({ name: 'dataset_files', type: 'jsonb', default: () => "'[]'::jsonb" })
  datasetFiles: ChallengeDataFile[]

  @Column({ name: 'data_fields', type: 'jsonb', default: () => "'[]'::jsonb" })
  dataFields: ChallengeDataField[]

  @Column({ name: 'data_explorer_files', type: 'jsonb', default: () => "'[]'::jsonb" })
  dataExplorerFiles: ChallengeDataExplorerFile[]

  @Column({ name: 'summary', type: 'jsonb', default: () => "'[]'::jsonb" })
  summary: ChallengeDataSummaryItem[]

  @Column({ name: 'metadata', type: 'jsonb', default: () => "'[]'::jsonb" })
  metadata: ChallengeDataMetadataItem[]

  @Column({ name: 'download_command', type: 'text', nullable: true })
  downloadCommand?: string | null

  @Column({ name: 'banner', type: 'jsonb', nullable: true })
  banner?: ChallengeDataBanner | null

  @Column({ name: 'actions', type: 'jsonb', nullable: true })
  actions?: ChallengeDataActions | null

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date
}
