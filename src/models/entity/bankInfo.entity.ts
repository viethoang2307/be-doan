import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { UserEntity } from './user.entity'

@Entity('bank_info')
export class BankInfoEntity extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number

  @Column({ type: 'varchar', length: 80 })
  bank_name: string

  @Column({ type: 'varchar', length: 190, unique: true })
  account_number: string

  @Column({ type: 'varchar', length: 120 })
  account_holder: string

  @Column({ type: 'varchar', length: 255 })
  description: string

  @ManyToOne(() => UserEntity, (u) => u.bankInfos)
  @JoinColumn({ name: 'user_id' })
  user: UserEntity

}
