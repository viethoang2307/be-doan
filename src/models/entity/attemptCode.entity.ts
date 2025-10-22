import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { AttemptEntity } from './attempt.entity'

@Entity('attempt_codes')
export class AttemptCodeEntity extends BaseEntity {
  @Column({ type: 'bigint' })
  attemptId: number

  @Column({ type: 'int' })
  roomNo: number

  @Column({ type: 'varchar', length: 64 })
  secretCode: string

  @Column({ type: 'timestamp' })
  issuedAt: Date

  @ManyToOne(() => AttemptEntity, (a) => a.attemptCodes)
  @JoinColumn({ name: 'attemptId' })
  attempt: AttemptEntity
}
