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

@Entity({ name: 'challenge_evaluation_criterion' })
@Index('idx_challenge_evaluation_criterion_challenge', ['challengeId'])
export class ChallengeEvaluationCriterion {
  @PrimaryGeneratedColumn()
  id: number

  @Column({ name: 'challenge_id', type: 'varchar', length: 120 })
  challengeId: string

  @Column({ type: 'varchar', length: 255 })
  title: string

  @Column({ type: 'text' })
  description: string

  @Column({ type: 'varchar', length: 50, nullable: true })
  weight?: string | null

  @Column({ name: 'max_score', type: 'decimal', precision: 10, scale: 2, default: 100 })
  maxScore: number

  @Column({ name: 'display_order', type: 'int', default: 0 })
  displayOrder: number

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date

  @ManyToOne(() => Challenge, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'challenge_id', referencedColumnName: 'id' })
  challenge: Challenge
}

