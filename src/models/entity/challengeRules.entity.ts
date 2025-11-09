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
  description?: string | null

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date
}
