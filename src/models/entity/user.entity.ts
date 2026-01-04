import { Column, Entity, JoinTable, ManyToMany, OneToMany, PrimaryGeneratedColumn } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { DatasetEntity } from './dataset.entity'
import { DownloadHistoryEntity } from './download-history.entity'
import { FollowerEntity } from './follower.entity'
import { NotificationEntity } from './notification.entity'
import { OrderEntity } from './order.entity'
import { ReviewEntity } from './review.entity'
@Entity('users')
export class UserEntity extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number

  @Column({ type: 'varchar', length: 190, unique: true, nullable: true })
  email?: string | null

  @Column({ type: 'varchar', length: 120, nullable: true })
  displayName?: string | null

  @Column({ type: 'varchar', length: 255, nullable: true })
  avatar?: string | null

  @Column({ type: 'int', default: 0 })
  points: number

  @OneToMany(() => DatasetEntity, (d) => d.user)
  datasets: DatasetEntity[]

  @OneToMany(() => ReviewEntity, (r) => r.user)
  reviews: ReviewEntity[]

  @OneToMany(() => NotificationEntity, (n) => n.user)
  notifications: NotificationEntity[]

  @ManyToMany(() => DatasetEntity, (dataset) => dataset.users)
  @JoinTable({
    name: 'wishlists'
  })
  wishlist_datasets: DatasetEntity[]

  @OneToMany(() => OrderEntity, (o) => o.buyer)
  orders: OrderEntity[]

  @OneToMany(() => OrderEntity, (o) => o.seller)
  sales: OrderEntity[]

  @OneToMany(() => DownloadHistoryEntity, (dh) => dh.user)
  download_history: DownloadHistoryEntity[]

  @OneToMany(() => FollowerEntity, (f) => f.user)
  followers: FollowerEntity[]

  @OneToMany(() => FollowerEntity, (f) => f.follower)
  following: FollowerEntity[]
}
