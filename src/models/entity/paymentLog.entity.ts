import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { OrderEntity } from './order.entity'

/**
 * PaymentLog - Log callback từ cổng thanh toán
 * Lưu kết quả trả về từ webhook/callback của cổng thanh toán
 * Một Order có thể có nhiều PaymentLog
 */
@Entity('payment_logs')
export class PaymentLogEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 50 })
  status: string // PAID, CANCELLED, EXPIRED, FAILED

  @Column({ type: 'varchar', length: 100, unique: true })
  transaction_id: string // PayOS transaction reference (for idempotency)

  @Column({ type: 'varchar', length: 50, nullable: true })
  bank_code: string // Bank code from PayOS

  @Column({ type: 'varchar', length: 100, nullable: true })
  bank_account_number: string // Counter account number

  @Column({ type: 'varchar', length: 255, nullable: true })
  bank_account_name: string // Counter account name

  @Column({ type: 'float' })
  amount: number // Amount received

  @Column({ type: 'float', nullable: true })
  sender_amount: number // Amount sent by payer

  @Column({ type: 'varchar', length: 255, nullable: true })
  description: string // Transfer description

  @Column({ type: 'varchar', length: 50, nullable: true })
  callback_type: string // WEBHOOK, API_CHECK

  @Column({ type: 'timestamp', nullable: true })
  received_at: Date // When we received this callback

  @Column({ type: 'text', nullable: true })
  raw_payload: string // Store full webhook/API response for audit

  // Relations
  // PaymentLog N-1 Order
  @ManyToOne(() => OrderEntity, (o) => o.payment_logs)
  @JoinColumn({ name: 'order_id' })
  order: OrderEntity
}
