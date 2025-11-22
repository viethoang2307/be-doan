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

@Entity('bank_accounts')
export class BankAccountEntity {
  @PrimaryGeneratedColumn()
  id: number

  @Column({ type: 'int' })
  user_id: number

  @Column({ type: 'varchar', length: 80 })
  bank_name: string

  @Column({ type: 'varchar', length: 50 })
  bank_code: string

  @Column({ type: 'varchar', length: 190 })
  account_number: string

  @Column({ type: 'varchar', length: 120 })
  account_holder: string

  @Column({ type: 'boolean', default: false })
  is_default: boolean // Tài khoản mặc định

  @CreateDateColumn()
  created_at: Date

  @UpdateDateColumn()
  updated_at: Date

  @ManyToOne(() => UserEntity, (user) => user.bankAccounts)
  @JoinColumn({ name: 'user_id' })
  user: UserEntity
}
