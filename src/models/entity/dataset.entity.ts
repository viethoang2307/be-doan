import { Column, Entity, JoinColumn, JoinTable, ManyToMany, ManyToOne, OneToMany } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { DatasetTableEntity } from './datasetTable.entity'
import { DownloadHistoryEntity } from './download-history.entity'
import { OrderEntity } from './order.entity'
import { ReviewEntity } from './review.entity'
import { StorageObjectEntity } from './storageObject.entity'
import { TagEntity } from './tag.entity'
import { UserEntity } from './user.entity'

@Entity('datasets')
export class DatasetEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 160 })
  name: string

  @Column({ type: 'text', nullable: true })
  description: string

  @Column({ type: 'float' })
  price: number

  @Column({ type: 'text', default: '' })
  content: string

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

  @OneToMany(() => ReviewEntity, (r) => r.dataset)
  reviews: ReviewEntity[]

  @ManyToMany(() => UserEntity, (user) => user.wishlist_datasets)
  users: UserEntity[]

  @OneToMany(() => OrderEntity, (o) => o.dataset)
  orders: OrderEntity[]

  @OneToMany(() => DownloadHistoryEntity, (dh) => dh.dataset)
  download_history: DownloadHistoryEntity[]
}
