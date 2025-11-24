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
  filePath?: string
  fileSize?: number | null
  fileType?: string | null
}

export interface ChallengeDataField {
  name: string
  description: string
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

  @Column({ name: 'data_fields', type: 'jsonb', default: () => "'[]'::jsonb" })
  dataFields: ChallengeDataField[]

  @Column({ name: 'scoring_row_indices', type: 'jsonb', nullable: true })
  scoringRowIndices?: number[] | null

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date
}
