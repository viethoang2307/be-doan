import { Column, Entity, OneToMany } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { ApiKeyEntity } from './apiKey.entity'
import { DataSourceEntity } from './dataSource.entity'
import { DatasetEntity } from './dataset.entity'
import { OrgMemberEntity } from './orgMember.entity'
import { RoleEntity } from './role.entity'

@Entity('orgs')
export class OrgEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 120 })
  name: string

  @Column({ type: 'varchar', length: 120, unique: true })
  slug: string

  @OneToMany(() => OrgMemberEntity, (m) => m.org)
  members: OrgMemberEntity[]

  @OneToMany(() => ApiKeyEntity, (k) => k.org)
  apiKeys: ApiKeyEntity[]

  @OneToMany(() => RoleEntity, (r) => r.org)
  roles: RoleEntity[]

  @OneToMany(() => DataSourceEntity, (d) => d.org)
  dataSources: DataSourceEntity[]

  @OneToMany(() => DatasetEntity, (d) => d.org)
  datasets: DatasetEntity[]
}
