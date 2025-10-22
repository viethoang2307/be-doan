import { Entity, JoinColumn, ManyToOne } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { RoleEntity } from './role.entity'
import { UserEntity } from './user.entity'

@Entity('user_roles')
export class UserRoleEntity extends BaseEntity {
  @ManyToOne(() => UserEntity, (u) => u.userRoles)
  @JoinColumn({ name: 'user_id' })
  user: UserEntity

  @ManyToOne(() => RoleEntity, (r) => r.userRoles)
  @JoinColumn({ name: 'role_id' })
  role: RoleEntity
}
