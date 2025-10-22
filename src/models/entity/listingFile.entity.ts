import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { ListingEntity } from './listing.entity'

@Entity('listing_files')
export class ListingFileEntity extends BaseEntity {
  @Column({ type: 'bigint' })
  listingId: number

  @Column({ type: 'bigint' })
  storageObjectId: number

  @Column({ type: 'varchar', length: 200 })
  displayName: string

  @ManyToOne(() => ListingEntity, (listing) => listing.files)
  @JoinColumn({ name: 'listingId' })
  listing: ListingEntity
}
