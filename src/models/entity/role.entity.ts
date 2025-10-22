import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { OrgEntity } from './org.entity'
import { RolePermissionEntity } from './rolePermission.entity'
import { UserRoleEntity } from './userRole.entity'

@Entity('roles')
export class RoleEntity extends BaseEntity {
  @ManyToOne(() => OrgEntity, (o) => o.roles)
  @JoinColumn({ name: 'org_id' })
  org: OrgEntity

  @Column({ type: 'varchar', length: 80 })
  name: string

  @OneToMany(() => RolePermissionEntity, (p) => p.role)
  permissions: RolePermissionEntity[]

  @OneToMany(() => UserRoleEntity, (u) => u.role)
  userRoles: UserRoleEntity[]
}
