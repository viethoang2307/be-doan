import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { RoleEntity } from './role.entity'

@Entity('role_permissions')
export class RolePermissionEntity extends BaseEntity {
  @ManyToOne(() => RoleEntity, (r) => r.permissions)
  @JoinColumn({ name: 'role_id' })
  role: RoleEntity

  @Column({ type: 'varchar', length: 120 })
  perm: string
}
