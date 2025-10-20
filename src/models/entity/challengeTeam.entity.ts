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

export type ChallengeTeamMemberRole = 'leader' | 'member'
export type ChallengeTeamMemberStatus = 'pending' | 'accepted'

export interface ChallengeTeamMember {
  id: string
  name: string
  email: string
  role: ChallengeTeamMemberRole
  avatarUrl?: string | null
  status?: ChallengeTeamMemberStatus
}

@Entity({ name: 'challenge_team' })
@Index('idx_challenge_team_challenge', ['challengeId'])
export class ChallengeTeam {
  @PrimaryGeneratedColumn()
  id: number

  @Column({ name: 'challenge_id', type: 'varchar', length: 120 })
  challengeId: string

  @Column({ name: 'team_slug', type: 'varchar', length: 150, unique: true })
  teamSlug: string

  @Column({ name: 'team_name', type: 'varchar', length: 255 })
  teamName: string

  @Column({ name: 'looking_for_teammates', type: 'boolean', default: false })
  lookingForTeammates: boolean

  @Column({ name: 'max_size', type: 'smallint', default: 10 })
  maxSize: number

  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  members: ChallengeTeamMember[]

  @Column({ name: 'invitation_message', type: 'text', nullable: true })
  invitationMessage?: string | null

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date

  @ManyToOne(() => Challenge, (challenge) => challenge.teams, {
    onDelete: 'CASCADE'
  })
  @JoinColumn({ name: 'challenge_id', referencedColumnName: 'id' })
  challenge: Challenge
}
