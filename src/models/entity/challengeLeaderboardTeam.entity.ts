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

export interface ChallengeLeaderboardMember {
  name: string
  avatarUrl?: string
}

@Entity({ name: 'challenge_leaderboard_team' })
@Index('idx_challenge_leaderboard_team_rank', ['challengeId', 'rank'], { unique: true })
export class ChallengeLeaderboardTeam {
  @PrimaryGeneratedColumn()
  id: number

  @Column({ name: 'challenge_id', type: 'varchar', length: 120 })
  challengeId: string

  @Column({ name: 'team_name', type: 'varchar', length: 255 })
  teamName: string

  @Column({ name: 'team_avatar_url', type: 'text', nullable: true })
  teamAvatarUrl?: string | null

  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  members: ChallengeLeaderboardMember[]

  @Column({ type: 'smallint' })
  rank: number

  @Column({ type: 'text' })
  score: string

  @Column({ type: 'integer', default: 0 })
  entries: number

  @Column({ name: 'last_submission', type: 'text', nullable: true })
  lastSubmission?: string | null

  @Column({ type: 'text', nullable: true })
  joined?: string | null

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date

  @ManyToOne(() => Challenge, (challenge) => challenge.leaderboardTeams, {
    onDelete: 'CASCADE'
  })
  @JoinColumn({ name: 'challenge_id', referencedColumnName: 'id' })
  challenge: Challenge
}
