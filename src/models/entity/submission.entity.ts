import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { AttemptEntity } from './attempt.entity'
import { GradeEntity } from './grade.entity'
import { RoomEntity } from './room.entity'

@Entity('submissions')
export class SubmissionEntity extends BaseEntity {
  @Column({ type: 'bigint' })
  attemptId: number

  @Column({ type: 'bigint' })
  roomId: number

  @Column({ type: 'enum', enum: ['pending', 'graded', 'failed'] })
  status: string

  @Column({ type: 'varchar', length: 1024 })
  artifactUri: string

  @Column({ type: 'json' })
  metaJson: any

  @ManyToOne(() => AttemptEntity, (a) => a.submissions)
  @JoinColumn({ name: 'attemptId' })
  attempt: AttemptEntity

  @ManyToOne(() => RoomEntity, (r) => r.submissions)
  @JoinColumn({ name: 'roomId' })
  room: RoomEntity

  @OneToMany(() => GradeEntity, (g) => g.submission)
  grades: GradeEntity[]
}
