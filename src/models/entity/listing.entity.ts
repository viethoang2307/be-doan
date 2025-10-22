import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { DatasetEntity } from './dataset.entity'
import { LicenseEntity } from './license.entity'
import { ListingFileEntity } from './listingFile.entity'
import { OrderEntity } from './order.entity'
import { ReviewEntity } from './review.entity'
import { VendorEntity } from './vendor.entity'

@Entity('listings')
export class ListingEntity extends BaseEntity {
  @Column({ type: 'bigint' })
  vendorId: number

  @Column({ type: 'bigint', nullable: true })
  datasetId: number

  @Column({ type: 'varchar', length: 200 })
  title: string

  @Column({ type: 'varchar', length: 200, unique: true })
  slug: string

  @Column({ type: 'varchar' })
  description: string

  @Column({ type: 'enum', enum: ['tabular', 'image', 'text', 'timeseries', 'geo', 'other'] })
  category: string

  @Column({ type: 'enum', enum: ['private', 'unlisted', 'public'] })
  visibility: string

  @Column({ type: 'int' })
  basePriceCents: number

  @Column({ type: 'char', length: 3 })
  currency: string

  @Column({ type: 'enum', enum: ['personal', 'commercial', 'research', 'custom'] })
  licenseType: string

  @Column({ type: 'varchar', length: 500 })
  termsUrl: string

  @Column({ type: 'decimal', precision: 3, scale: 2 })
  ratingAvg: number

  @Column({ type: 'int' })
  ratingCount: number

  @Column({ type: 'timestamp', nullable: true })
  updatedAt: Date

  @ManyToOne(() => VendorEntity, (v) => v.listings)
  @JoinColumn({ name: 'vendorId' })
  vendor: VendorEntity

  @ManyToOne(() => DatasetEntity)
  @JoinColumn({ name: 'datasetId' })
  dataset: DatasetEntity

  @OneToMany(() => ListingFileEntity, (lf) => lf.listing)
  files: ListingFileEntity[]

  @OneToMany(() => OrderEntity, (order) => order.listing)
  orders: OrderEntity[]

  @OneToMany(() => LicenseEntity, (lic) => lic.listing)
  licenses: LicenseEntity[]

  @OneToMany(() => ReviewEntity, (rev) => rev.listing)
  reviews: ReviewEntity[]
}
