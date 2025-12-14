import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { DatasetEntity } from './dataset.entity'

@Entity('storage_objects')
export class StorageObjectEntity extends BaseEntity {
  @ManyToOne(() => DatasetEntity, (d) => d.storageObjects)
  @JoinColumn({ name: 'dataset_id' })
  dataset: DatasetEntity

  @Column({ type: 'varchar', length: 255 })
  fieldName: string

  @Column({ type: 'varchar', length: 1024 })
  uri: string

  @Column({ type: 'varchar', length: 500 })
  originalName: string

  @Column({ type: 'varchar', length: 100 })
  mimeType: string

  @Column({ type: 'varchar', length: 20, nullable: true })
  format?: string

  @Column({ type: 'varchar', length: 255, nullable: true })
  filename?: string

  @Column({ type: 'bigint', nullable: true })
  size?: number

  @Column({ type: 'varchar', length: 50, nullable: true })
  encoding?: string

  @Column({
    type: 'enum',
    enum: ['dataset', 'test_dataset', 'thumbnail'],
    default: 'dataset'
  })
  fileType: 'dataset' | 'test_dataset' | 'thumbnail'

  @Column({ type: 'bigint', nullable: true })
  byteSize?: number

  @Column({ type: 'bigint', nullable: true })
  rowCount?: number

  @Column({ type: 'varchar', length: 128, nullable: true })
  etag?: string
}
