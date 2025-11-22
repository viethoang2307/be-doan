import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm'
import { OrderEntity } from './order.entity'

@Entity('payment_logs')
export class PaymentLogEntity {
  @PrimaryGeneratedColumn()
  id: number

  @Column({ type: 'int' })
  order_id: number

  @Column({ type: 'varchar', length: 50 })
  status: string

  @Column({ type: 'varchar', length: 100, unique: true })
  transaction_id: string // PayOS transaction ID (for idempotency)

  @Column({ type: 'varchar', length: 50 })
  bank_code: string

  @Column({ type: 'float' })
  amount: number

  @Column({ type: 'float' })
  sender_amount: number

  @Column()
  webhook_receive_time: Date

  @Column({ type: 'text', nullable: true })
  webhook_payload: string // Store full webhook for audit

  @ManyToOne(() => OrderEntity, (o) => o.payment_logs)
  @JoinColumn({ name: 'order_id' })
  order: OrderEntity
}
