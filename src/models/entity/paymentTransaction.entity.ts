import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { OrderEntity } from './order.entity'

/**
 * PaymentTransaction - Phiên thanh toán
 * Sinh ra khi người dùng nhấn "Thanh toán"
 * Một Order có thể có nhiều PaymentTransaction (nếu thanh toán thất bại và thử lại)
 */
@Entity('payment_transactions')
export class PaymentTransactionEntity extends BaseEntity {
  @Column({ type: 'int' })
  order_id: number

  @Column({ type: 'varchar', length: 20, unique: true })
  order_code: string // PayOS order code (unique per transaction)

  @Column({ type: 'float' })
  amount: number

  @Column({ type: 'varchar', length: 50, default: 'PENDING' })
  status: string // PENDING, PAID, CANCELLED, EXPIRED

  @Column({ type: 'text', nullable: true })
  payment_link: string // PayOS checkout URL

  @Column({ type: 'text', nullable: true })
  qr_content: string // QR code content

  @Column({ type: 'varchar', length: 100, nullable: true })
  description: string // Payment description (max 25 chars for PayOS)

  @Column({ type: 'varchar', length: 50, nullable: true })
  payment_gateway: string // PAYOS, etc.

  @Column({ type: 'timestamp', nullable: true })
  expired_at: Date // Link expiration time

  @Column({ type: 'timestamp', nullable: true })
  paid_at: Date // When payment was completed

  @Column({ type: 'varchar', length: 255, nullable: true })
  cancellation_reason: string

  // Relations
  // PaymentTransaction N-1 Order
  @ManyToOne(() => OrderEntity, (o) => o.payment_transactions)
  @JoinColumn({ name: 'order_id' })
  order: OrderEntity
}
