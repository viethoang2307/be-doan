import { Column, Entity, JoinTable, ManyToMany, OneToMany, PrimaryGeneratedColumn } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { ApiKeyEntity } from './apiKey.entity'
import { DataCardEntity } from './dataCard.entity'
import { OrgMemberEntity } from './orgMember.entity'
import { UserRoleEntity } from './userRole.entity'
import { BankInfoEntity } from './bankInfo.entity'
import { DatasetEntity } from './dataset.entity'
import { ReviewEntity } from './review.entity'
import { NotificationEntity } from './notification.entity'
import { OrderEntity } from './order.entity'
import { FollowerEntity } from './follower.entity'

@Entity('users')
export class UserEntity extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number

  @Column({ type: 'varchar', length: 190, unique: true, nullable: true })
  email?: string | null

  @Column({ type: 'varchar', length: 120, nullable: true })
  displayName?: string | null

  @Column({ nullable: true })
  passwordHash: string

  @Column({ type: 'varchar', length: 255, nullable: true })
  avatar?: string | null

  @OneToMany(() => OrgMemberEntity, (m) => m.user)
  orgMembers: OrgMemberEntity[]

  @OneToMany(() => ApiKeyEntity, (k) => k.createdBy)
  apiKeys: ApiKeyEntity[]

  @OneToMany(() => UserRoleEntity, (r) => r.user)
  userRoles: UserRoleEntity[]

  @OneToMany(() => DataCardEntity, (c) => c.createdBy)
  dataCards: DataCardEntity[]

  @OneToMany(() => BankInfoEntity, (b) => b.user)
  bankInfos: BankInfoEntity[]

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

  @ManyToMany(() => DatasetEntity, (dataset) => dataset.user_downloads)
  @JoinTable({
    name: 'download_history'
  })
  dataset_downloads: DatasetEntity[]

  @OneToMany(() => FollowerEntity, (f) => f.user)
  followers: FollowerEntity[] 

  @OneToMany(() => FollowerEntity, (f) => f.follower)
  following: FollowerEntity[] 
}
