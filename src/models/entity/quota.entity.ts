import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { OrgEntity } from './org.entity'

@Entity('quotas')
export class QuotaEntity extends BaseEntity {
  @Column({ type: 'bigint' })
  orgId: number

  @Column({ type: 'enum', enum: ['queries_per_day', 'rows_per_day', 'llm_tokens_per_day'] })
  kind: string

  @Column({ type: 'bigint' })
  limitVal: number

  @Column({ type: 'enum', enum: ['day', 'month'] })
  window: string

  @Column({ type: 'timestamp', nullable: true })
  updatedAt: Date

  @ManyToOne(() => OrgEntity)
  @JoinColumn({ name: 'orgId' })
  org: OrgEntity
}
