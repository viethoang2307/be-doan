import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from 'typeorm'
import { UserEntity } from './user.entity'

@Entity('withdrawals')
export class WithdrawalEntity {
  @PrimaryGeneratedColumn()
  id: number

  @Column({ type: 'int' })
  user_id: number

  @Column({ type: 'decimal', precision: 15, scale: 2 })
  amount: number

  @Column({ type: 'varchar', length: 80 })
  bank_name: string

  @Column({ type: 'varchar', length: 50 })
  bank_code: string

  @Column({ type: 'varchar', length: 190 })
  account_number: string

  @Column({ type: 'varchar', length: 120 })
  account_holder: string

  @Column({ type: 'varchar', length: 50, default: 'PENDING' })
  status: string // PENDING, PROCESSING, SUCCESS, FAILED

  @Column({ type: 'varchar', length: 255, nullable: true })
  payos_transaction_id: string // PayOS payout transaction ID

  @Column({ type: 'text', nullable: true })
  note: string

  @Column({ type: 'text', nullable: true })
  failure_reason: string

  @CreateDateColumn()
  created_at: Date

  @UpdateDateColumn()
  updated_at: Date

  @Column({ type: 'timestamp', nullable: true })
  processed_at: Date

  @ManyToOne(() => UserEntity, (user) => user.withdrawals)
  @JoinColumn({ name: 'user_id' })
  user: UserEntity
}
