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

export enum ChallengeDataFileType {
  TRAINING = 'training',
  TEST = 'test',
  EXAMPLE_SUBMISSION = 'exampleSubmission',
  EXPECTED_OUTPUT = 'expectedOutput'
}

@Entity({ name: 'challenge_data_file' })
@Index('idx_challenge_data_file_challenge', ['challengeId'])
@Index('idx_challenge_data_file_type', ['fileType'])
export class ChallengeDataFile {
  @PrimaryGeneratedColumn()
  id: number

  @Column({ name: 'challenge_id', type: 'varchar', length: 120 })
  challengeId: string

  @ManyToOne(() => Challenge, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'challenge_id', referencedColumnName: 'id' })
  challenge: Challenge

  @Column({ name: 'file_name', type: 'varchar', length: 255 })
  fileName: string

  @Column({ name: 'file_path', type: 'text' })
  filePath: string

  @Column({ type: 'text', nullable: true })
  description?: string | null

  @Column({ name: 'file_size', type: 'bigint', nullable: true })
  fileSize?: number | null

  @Column({ name: 'file_type', type: 'varchar', length: 100, nullable: true })
  fileType?: string | null

  @Column({ 
    name: 'category', 
    type: 'enum', 
    enum: ChallengeDataFileType,
    nullable: true
  })
  category: ChallengeDataFileType | null

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date
}





