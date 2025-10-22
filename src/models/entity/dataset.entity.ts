import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { DataCardEntity } from './dataCard.entity'
import { DatasetTableEntity } from './datasetTable.entity'
import { DataSourceEntity } from './dataSource.entity'
import { OrgEntity } from './org.entity'
import { StorageObjectEntity } from './storageObject.entity'
import { UserEntity } from './user.entity'

@Entity('datasets')
export class DatasetEntity extends BaseEntity {
  @ManyToOne(() => OrgEntity, (o) => o.datasets)
  @JoinColumn({ name: 'org_id' })
  org: OrgEntity

  @ManyToOne(() => DataSourceEntity, (s) => s.datasets)
  @JoinColumn({ name: 'data_source_id' })
  dataSource: DataSourceEntity

  @Column({ type: 'varchar', length: 160 })
  name: string

  @Column({ type: 'varchar', length: 160, unique: true })
  slug: string

  @Column({ type: 'text', nullable: true })
  description: string

  @Column({ type: 'jsonb', nullable: true })
  tags: string[]

  @Column({
    type: 'enum',
    enum: ['private', 'org', 'public']
  })
  visibility: string

  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'created_by' })
  createdBy: UserEntity

  @OneToMany(() => StorageObjectEntity, (s) => s.dataset)
  storageObjects: StorageObjectEntity[]

  @OneToMany(() => DatasetTableEntity, (t) => t.dataset)
  tables: DatasetTableEntity[]

  @OneToMany(() => DataCardEntity, (c) => c.dataset)
  dataCards: DataCardEntity[]
}
