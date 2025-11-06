import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm'
import { Challenge } from './challenge.entity'
import { UserEntity } from './user.entity'

export enum ParticipantStatus {
  ACTIVE = 'active',
  WITHDRAWN = 'withdrawn'
}

@Entity({ name: 'challenge_participant' })
@Index('idx_challenge_participant_user_challenge', ['userId', 'challengeId'], { unique: true })
@Index('idx_challenge_participant_challenge', ['challengeId'])
@Index('idx_challenge_participant_user', ['userId'])
export class ChallengeParticipant {
  @PrimaryGeneratedColumn()
  id: number

  @Column({ name: 'user_id', type: 'int' })
  userId: number

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id', referencedColumnName: 'id' })
  user: UserEntity

  @Column({ name: 'challenge_id', type: 'varchar', length: 120 })
  challengeId: string

  @ManyToOne(() => Challenge, (challenge) => challenge.participants, {
    onDelete: 'CASCADE'
  })
  @JoinColumn({ name: 'challenge_id', referencedColumnName: 'id' })
  challenge: Challenge

  @Column({
    type: 'enum',
    enum: ParticipantStatus,
    default: ParticipantStatus.ACTIVE
  })
  status: ParticipantStatus

  @Column({ name: 'joined_at', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  joinedAt: Date

  @Column({ name: 'withdrawn_at', type: 'timestamp', nullable: true })
  withdrawnAt?: Date | null

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date
}

