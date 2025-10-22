import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { OrgEntity } from './org.entity'
import { UserEntity } from './user.entity'

@Entity('org_members')
export class OrgMemberEntity extends BaseEntity {
  @ManyToOne(() => OrgEntity, (o) => o.members)
  @JoinColumn({ name: 'org_id' })
  org: OrgEntity

  @ManyToOne(() => UserEntity, (u) => u.orgMembers)
  @JoinColumn({ name: 'user_id' })
  user: UserEntity

  @Column({
    type: 'enum',
    enum: ['owner', 'admin', 'analyst', 'viewer']
  })
  role: string

  @Column({ type: 'timestamp' })
  joinedAt: Date
}
