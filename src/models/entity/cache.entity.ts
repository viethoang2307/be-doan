import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { OrgEntity } from './org.entity'

@Entity('caches')
export class CacheEntity extends BaseEntity {
  @Column({ type: 'bigint' })
  orgId: number

  @Column({ type: 'enum', enum: ['duckdb', 'postgres', 'mysql'] })
  engine: string

  @Column({ type: 'char', length: 64 })
  sqlHash: string

  @Column({ type: 'jsonb', nullable: true })
  payload: Buffer

  @Column({ type: 'json' })
  metaJson: any

  @Column({ type: 'timestamp', nullable: true })
  expiresAt: Date

  @ManyToOne(() => OrgEntity)
  @JoinColumn({ name: 'orgId' })
  org: OrgEntity
}
