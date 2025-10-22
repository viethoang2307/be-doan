import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { ListingEntity } from './listing.entity'

@Entity('orders')
export class OrderEntity extends BaseEntity {
  @Column({ type: 'bigint' })
  listingId: number

  @ManyToOne(() => ListingEntity, (listing) => listing.orders)
  @JoinColumn({ name: 'listingId' })
  listing: ListingEntity
}
