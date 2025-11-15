import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { DatasetEntity } from './dataset.entity'
import { DatasetColumnEntity } from './datasetColumn.entity'

@Entity('dataset_tables')
export class DatasetTableEntity extends BaseEntity {
  @ManyToOne(() => DatasetEntity, (d) => d.tables)
  @JoinColumn({ name: 'dataset_id' })
  dataset: DatasetEntity

  @Column({ type: 'varchar', length: 190 })
  tableName: string

  @Column({ type: 'varchar', length: 1024, nullable: true })
  uri: string

  @Column({ type: 'bigint' })
  rowEstimate: number

  @OneToMany(() => DatasetColumnEntity, (c) => c.table)
  columns: DatasetColumnEntity[]
}
