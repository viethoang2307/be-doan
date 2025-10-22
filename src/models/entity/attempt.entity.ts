import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { AttemptCodeEntity } from './attemptCode.entity'
import { ChallengeEntity } from './challenge.entity'
import { SubmissionEntity } from './submission.entity'
import { UserEntity } from './user.entity'

@Entity('attempts')
export class AttemptEntity extends BaseEntity {
  @Column({ type: 'bigint' })
  challengeId: number

  @Column({ type: 'bigint' })
  userId: number

  @Column({ type: 'int' })
  roomsPassed: number

  @Column({ type: 'decimal', precision: 6, scale: 2 })
  totalScore: number

  @Column({ type: 'timestamp' })
  startedAt: Date

  @Column({ type: 'timestamp', nullable: true })
  finishedAt: Date

  @ManyToOne(() => ChallengeEntity, (ch) => ch.attempts)
  @JoinColumn({ name: 'challengeId' })
  challenge: ChallengeEntity

  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'userId' })
  user: UserEntity

  @OneToMany(() => SubmissionEntity, (sub) => sub.attempt)
  submissions: SubmissionEntity[]

  @OneToMany(() => AttemptCodeEntity, (ac) => ac.attempt)
  attemptCodes: AttemptCodeEntity[]
}
