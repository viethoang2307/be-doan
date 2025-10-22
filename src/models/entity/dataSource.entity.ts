import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { DatasetEntity } from './dataset.entity'
import { OrgEntity } from './org.entity'

@Entity('data_sources')
export class DataSourceEntity extends BaseEntity {
  @ManyToOne(() => OrgEntity, (o) => o.dataSources)
  @JoinColumn({ name: 'org_id' })
  org: OrgEntity

  @Column({
    type: 'enum',
    enum: ['postgres', 'mysql', 'duckdb', 'minio', 's3', 'gcs', 'http']
  })
  type: string

  @Column({ type: 'varchar', length: 120 })
  name: string

  @Column({ type: 'jsonb' })
  configJson: Record<string, any>

  @OneToMany(() => DatasetEntity, (d) => d.dataSource)
  datasets: DatasetEntity[]
}
