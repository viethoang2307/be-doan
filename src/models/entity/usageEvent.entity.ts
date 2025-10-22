import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { OrgEntity } from './org.entity'
import { UserEntity } from './user.entity'

@Entity('usage_events')
export class UsageEventEntity extends BaseEntity {
  @Column({ type: 'bigint' })
  orgId: number

  @Column({ type: 'bigint', nullable: true })
  userId: number

  @Column({ type: 'enum', enum: ['query_run', 'cache_hit', 'llm_call', 'chart_render', 'report_generate'] })
  kind: string

  @Column({ type: 'bigint' })
  amount: number

  @Column({ type: 'json' })
  metaJson: any

  @ManyToOne(() => OrgEntity)
  @JoinColumn({ name: 'orgId' })
  org: OrgEntity

  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'userId' })
  user: UserEntity
}
