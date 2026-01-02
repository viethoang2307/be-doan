import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { DatasetEntity } from './dataset.entity'
import { PaymentLogEntity } from './paymentLog.entity'
import { PaymentTransactionEntity } from './paymentTransaction.entity'
import { UserEntity } from './user.entity'

/**
 * Order - Đơn hàng
 * Một Order có thể có nhiều PaymentTransaction (nếu thanh toán thất bại và thử lại)
 * Một Order có thể có nhiều PaymentLog (từ các transaction khác nhau)
 */
@Entity('orders')
export class OrderEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 50, default: 'PENDING_PAYMENT' })
  status: string // PENDING_PAYMENT, PAID, CANCELLED

  // Relations
  @ManyToOne(() => UserEntity, (u) => u.orders)
  @JoinColumn({ name: 'buyer_id' })
  buyer: UserEntity

  @ManyToOne(() => UserEntity, (u) => u.sales)
  @JoinColumn({ name: 'seller_id' })
  seller: UserEntity

  @ManyToOne(() => DatasetEntity, (d) => d.orders)
  @JoinColumn({ name: 'dataset_id' })
  dataset: DatasetEntity

  // Order 1-N PaymentTransaction
  @OneToMany(() => PaymentTransactionEntity, (pt) => pt.order)
  payment_transactions: PaymentTransactionEntity[]

  // Order 1-N PaymentLog
  @OneToMany(() => PaymentLogEntity, (p) => p.order)
  payment_logs: PaymentLogEntity[]
}
