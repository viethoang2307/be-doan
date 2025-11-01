import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { ApiKeyEntity } from './apiKey.entity'
import { DataCardEntity } from './dataCard.entity'
import { OrgMemberEntity } from './orgMember.entity'
import { UserRoleEntity } from './userRole.entity'

@Entity('users')
export class UserEntity extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number

  @Column({ type: 'varchar', length: 190, unique: true })
  email: string

  @Column({ type: 'varchar', length: 120 })
  displayName: string

  @Column({ nullable: true })
  passwordHash: string

  @Column({ type: 'varchar', length: 255 })
  avatar: string

  @OneToMany(() => OrgMemberEntity, (m) => m.user)
  orgMembers: OrgMemberEntity[]

  @OneToMany(() => ApiKeyEntity, (k) => k.createdBy)
  apiKeys: ApiKeyEntity[]

  @OneToMany(() => UserRoleEntity, (r) => r.user)
  userRoles: UserRoleEntity[]

  @OneToMany(() => DataCardEntity, (c) => c.createdBy)
  dataCards: DataCardEntity[]
}
