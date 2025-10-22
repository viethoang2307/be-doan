import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { OrgEntity } from './org.entity'
import { UserEntity } from './user.entity'

@Entity('api_keys')
export class ApiKeyEntity extends BaseEntity {
  @ManyToOne(() => OrgEntity, (o) => o.apiKeys)
  @JoinColumn({ name: 'org_id' })
  org: OrgEntity

  @Column({ type: 'varchar', length: 120 })
  name: string

  @Column({ type: 'bytea' })
  tokenHash: Buffer

  @Column({ type: 'jsonb' })
  scopes: Record<string, any>

  @ManyToOne(() => UserEntity, (u) => u.apiKeys)
  @JoinColumn({ name: 'created_by' })
  createdBy: UserEntity

  @Column({ type: 'timestamp', nullable: true })
  revokedAt: Date | null
}
