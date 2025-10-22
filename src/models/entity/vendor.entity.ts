import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { ListingEntity } from './listing.entity'
import { OrgEntity } from './org.entity'

@Entity('vendors')
export class VendorEntity extends BaseEntity {
  @Column({ type: 'bigint' })
  orgId: number

  @Column({ type: 'varchar', length: 160 })
  name: string

  @Column({ type: 'varchar', length: 160, unique: true })
  slug: string

  @Column({ type: 'text' })
  bio: string

  @ManyToOne(() => OrgEntity)
  @JoinColumn({ name: 'orgId' })
  org: OrgEntity

  @OneToMany(() => ListingEntity, (listing) => listing.vendor)
  listings: ListingEntity[]
}
