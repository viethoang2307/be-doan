import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { RoomEntity } from './room.entity'

@Entity('tasks')
export class TaskEntity extends BaseEntity {
  @Column({ type: 'bigint' })
  roomId: number

  @Column({ type: 'enum', enum: ['cleaning', 'kpi', 'viz', 'ml', 'bigsql'] })
  type: string

  @Column({ type: 'json' })
  requirements: any

  @Column({ type: 'json' })
  outputSpec: any

  @ManyToOne(() => RoomEntity, (r) => r.tasks)
  @JoinColumn({ name: 'roomId' })
  room: RoomEntity
}
