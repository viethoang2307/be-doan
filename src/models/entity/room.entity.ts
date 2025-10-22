import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { ChallengeEntity } from './challenge.entity'
import { SubmissionEntity } from './submission.entity'
import { TaskEntity } from './task.entity'

@Entity('rooms')
export class RoomEntity extends BaseEntity {
  @Column({ type: 'bigint' })
  challengeId: number

  @Column({ type: 'int' })
  roomNo: number

  @Column({ type: 'varchar', length: 160 })
  name: string

  @Column({ type: 'text' })
  description: string

  @Column({ type: 'json' })
  datasetRef: any

  @Column({ type: 'json' })
  expectedRef: any

  @Column({ type: 'int' })
  weightPct: number

  @Column({ type: 'json' })
  bonusRules: any

  @ManyToOne(() => ChallengeEntity, (ch) => ch.rooms)
  @JoinColumn({ name: 'challengeId' })
  challenge: ChallengeEntity

  @OneToMany(() => TaskEntity, (task) => task.room)
  tasks: TaskEntity[]

  @OneToMany(() => SubmissionEntity, (sub) => sub.room)
  submissions: SubmissionEntity[]
}
