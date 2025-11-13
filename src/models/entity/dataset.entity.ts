import { Column, Entity, JoinColumn, JoinTable, ManyToMany, ManyToOne, OneToMany } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { DataCardEntity } from './dataCard.entity'
import { DatasetTableEntity } from './datasetTable.entity'
import { DataSourceEntity } from './dataSource.entity'
import { OrgEntity } from './org.entity'
import { StorageObjectEntity } from './storageObject.entity'
import { UserEntity } from './user.entity'
import { ReviewEntity } from './review.entity'
import { OrderEntity } from './order.entity'
import { TagEntity } from './tag.entity'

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

  @Column({ type: 'float' })
  price: number

  @Column({ type: 'varchar', length: 255 })
  url: string

  @Column({ type: 'varchar', length: 32, nullable: true })
  format: string

  @Column({ type: 'varchar', length: 255 })
  thumbnail: string

  @Column({ type: 'text' })
  license: string

  @Column({ type: 'text' })
  terms: string

  @Column({ type: 'float' })
  avg_rating: number

  @Column({ type: 'int' })
  total_downloads: number

  @Column({
    type: 'enum',
    enum: ['private', 'org', 'public']
  })
  visibility: string

  @ManyToMany(() => TagEntity, (tag) => tag.datasets)
  @JoinTable({
    name: 'dataset_tags'
  })
  tags: TagEntity[]

  @ManyToOne(() => UserEntity, (u) => u.datasets)
  @JoinColumn({ name: 'created_by' })
  user: UserEntity

  @OneToMany(() => StorageObjectEntity, (s) => s.dataset)
  storageObjects: StorageObjectEntity[]

  @OneToMany(() => DatasetTableEntity, (t) => t.dataset)
  tables: DatasetTableEntity[]

  @OneToMany(() => DataCardEntity, (c) => c.dataset)
  dataCards: DataCardEntity[]

  @OneToMany(() => ReviewEntity, (r) => r.dataset)
  reviews: ReviewEntity[]

  @ManyToMany(() => UserEntity, (user) => user.wishlist_datasets)
  users: UserEntity[]

  @OneToMany(() => OrderEntity, (o) => o.dataset)
  orders: OrderEntity[]

  @ManyToMany(() => UserEntity, (u) => u.dataset_downloads)
  user_downloads: UserEntity[]
}
