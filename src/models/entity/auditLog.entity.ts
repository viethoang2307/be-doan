import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { OrgEntity } from './org.entity'
import { UserEntity } from './user.entity'

@Entity('audit_logs')
export class AuditLogEntity extends BaseEntity {
  @Column({ type: 'bigint' })
  orgId: number

  @Column({ type: 'bigint', nullable: true })
  actorId: number

  @Column({ type: 'varchar', length: 160 })
  action: string

  @Column({ type: 'varchar', length: 200 })
  target: string

  @Column({ type: 'json' })
  details: any

  @ManyToOne(() => OrgEntity)
  @JoinColumn({ name: 'orgId' })
  org: OrgEntity

  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'actorId' })
  actor: UserEntity
}
