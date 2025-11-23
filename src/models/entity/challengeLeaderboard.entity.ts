import { Challenge } from '@/models/entity/challenge.entity'
import { UserEntity } from '@/models/entity/user.entity'
import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm'

@Entity({ name: 'challenge_leaderboard' })
@Index('idx_challenge_leaderboard_rank', ['challengeId', 'rank'], { unique: true })
export class ChallengeLeaderboardEntry {
  @PrimaryGeneratedColumn()
  id: number

  @Column({ name: 'challenge_id', type: 'varchar', length: 120 })
  challengeId: string

  @Column({ name: 'created_by', type: 'integer', nullable: true })
  createdBy?: number | null

  @ManyToOne(() => UserEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'created_by', referencedColumnName: 'id' })
  user?: UserEntity | null

  @Column({ type: 'text', nullable: true })
  score?: string | null

  @Column({ type: 'integer', default: 0 })
  entries: number

  @Column({ type: 'smallint' })
  rank: number

  @Column({ name: 'last_submission', type: 'text', nullable: true })
  lastSubmission?: string | null

  @Column({ type: 'text', nullable: true })
  joined?: string | null

  @Column({ name: 'is_final', type: 'boolean', default: false })
  isFinal: boolean

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date

  @ManyToOne(() => Challenge, (challenge) => challenge.leaderboard, {
    onDelete: 'CASCADE'
  })
  @JoinColumn({ name: 'challenge_id', referencedColumnName: 'id' })
  challenge: Challenge
}
