import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { AttemptEntity } from './attempt.entity'
import { GradeEntity } from './grade.entity'
import { RoomEntity } from './room.entity'

@Entity('submissions')
export class SubmissionEntity extends BaseEntity {
  @Column({ type: 'bigint', nullable: true })
  attemptId?: number | null

  @Column({ type: 'bigint', nullable: true })
  roomId?: number | null

  @Column({ type: 'enum', enum: ['pending', 'graded', 'failed'], nullable: true })
  status?: string | null

  @Column({ type: 'varchar', length: 1024, nullable: true })
  artifactUri?: string | null

  @Column({ type: 'json', nullable: true })
  metaJson?: any | null

  @ManyToOne(() => AttemptEntity, (a) => a.submissions)
  @JoinColumn({ name: 'attemptId' })
  attempt: AttemptEntity

  @ManyToOne(() => RoomEntity, (r) => r.submissions)
  @JoinColumn({ name: 'roomId' })
  room: RoomEntity

  @OneToMany(() => GradeEntity, (g) => g.submission)
  grades: GradeEntity[]
}
