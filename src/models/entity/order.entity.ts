import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm'
import { DatasetEntity } from './dataset.entity'
import { PaymentLogEntity } from './paymentLog.entity'
import { UserEntity } from './user.entity'

@Entity('orders')
export class OrderEntity {
  @PrimaryGeneratedColumn()
  id: number

  @Column({ type: 'int' })
  buyer_id: number

  @Column({ type: 'int' })
  seller_id: number

  @Column({ type: 'int' })
  dataset_id: number

  @Column({ type: 'float' })
  amount: number

  @Column({ type: 'varchar', length: 50 })
  status: string // PENDING_PAYMENT, PAID, FAILED

  @Column({ type: 'varchar', length: 255, nullable: true })
  order_code: string // Unique code for PayOS

  @Column({ type: 'text', nullable: true })
  payment_link: string // PayOS payment link

  @Column({ type: 'varchar', length: 50 })
  transfer_note: string

  @Column({ type: 'text' })
  qr_content: string

  @Column({ type: 'varchar', length: 255 })
  payment_method: string

  @CreateDateColumn()
  created_at: Date

  @Column({ nullable: true })
  payment_time: Date

  @ManyToOne(() => UserEntity, (u) => u.orders)
  @JoinColumn({ name: 'buyer_id' })
  buyer: UserEntity

  @ManyToOne(() => UserEntity, (u) => u.sales)
  @JoinColumn({ name: 'seller_id' })
  seller: UserEntity

  @ManyToOne(() => DatasetEntity, (d) => d.orders)
  @JoinColumn({ name: 'dataset_id' })
  dataset: DatasetEntity

  @OneToMany(() => PaymentLogEntity, (p) => p.order)
  payment_logs: PaymentLogEntity[]
}
