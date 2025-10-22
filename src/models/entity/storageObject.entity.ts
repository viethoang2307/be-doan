import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { DatasetEntity } from './dataset.entity'

@Entity('storage_objects')
export class StorageObjectEntity extends BaseEntity {
  @ManyToOne(() => DatasetEntity, (d) => d.storageObjects)
  @JoinColumn({ name: 'dataset_id' })
  dataset: DatasetEntity

  @Column({ type: 'varchar', length: 1024 })
  uri: string

  @Column({
    type: 'enum',
    enum: ['parquet', 'csv', 'json', 'orc', 'delta']
  })
  format: string

  @Column({ type: 'bigint' })
  byteSize: number

  @Column({ type: 'bigint' })
  rowCount: number

  @Column({ type: 'varchar', length: 128 })
  etag: string
}
