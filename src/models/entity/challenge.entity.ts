import { Column, Entity, OneToMany } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { AttemptEntity } from './attempt.entity'
import { RoomEntity } from './room.entity'

@Entity('challenges')
export class ChallengeEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 80, unique: true })
  code: string

  @Column({ type: 'varchar', length: 200 })
  title: string

  @Column({ type: 'text' })
  storyline: string

  @Column({ type: 'timestamp' })
  startAt: Date

  @Column({ type: 'timestamp' })
  endAt: Date

  @OneToMany(() => RoomEntity, (room) => room.challenge)
  rooms: RoomEntity[]

  @OneToMany(() => AttemptEntity, (attempt) => attempt.challenge)
  attempts: AttemptEntity[]
}
