import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from 'typeorm'
import { UserEntity } from './user.entity'

@Entity('wallets')
export class WalletEntity {
  @PrimaryGeneratedColumn()
  id: number

  @Column({ type: 'int', unique: true })
  user_id: number

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  balance: number // Tổng số dư

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  available_balance: number // Số dư có thể rút

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  pending_balance: number // Số dư đang chờ

  @CreateDateColumn()
  created_at: Date

  @UpdateDateColumn()
  updated_at: Date

  @OneToOne(() => UserEntity, (user) => user.wallet)
  @JoinColumn({ name: 'user_id' })
  user: UserEntity
}
