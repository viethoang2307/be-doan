import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { ListingEntity } from './listing.entity'

@Entity('licenses')
export class LicenseEntity extends BaseEntity {
  @Column({ type: 'bigint' })
  listingId: number

  @ManyToOne(() => ListingEntity, (l) => l.licenses)
  @JoinColumn({ name: 'listingId' })
  listing: ListingEntity
}
