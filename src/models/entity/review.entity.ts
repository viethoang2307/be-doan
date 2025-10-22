import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { ListingEntity } from './listing.entity'

@Entity('reviews')
export class ReviewEntity extends BaseEntity {
  @Column({ type: 'bigint' })
  listingId: number

  @ManyToOne(() => ListingEntity, (l) => l.reviews)
  @JoinColumn({ name: 'listingId' })
  listing: ListingEntity
}
