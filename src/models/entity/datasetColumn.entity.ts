import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { DatasetTableEntity } from './datasetTable.entity'

@Entity('dataset_columns')
export class DatasetColumnEntity extends BaseEntity {
  @ManyToOne(() => DatasetTableEntity, (t) => t.columns)
  @JoinColumn({ name: 'dataset_table_id' })
  table: DatasetTableEntity

  @Column({ type: 'varchar', length: 190 })
  columnName: string

  @Column({ type: 'varchar', length: 80 })
  dataType: string

  @Column({ type: 'boolean' })
  nullable: boolean

  @Column({ type: 'jsonb', nullable: true })
  statsJson: Record<string, any>

  @Column({ type: 'int' })
  ordinalPos: number
}
