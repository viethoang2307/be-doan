import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { DatasetEntity } from './dataset.entity'
import { UserEntity } from './user.entity'

@Entity('data_cards')
export class DataCardEntity extends BaseEntity {
  @ManyToOne(() => DatasetEntity, (d) => d.dataCards)
  @JoinColumn({ name: 'dataset_id' })
  dataset: DatasetEntity

  @Column({ type: 'jsonb' })
  profileJson: Record<string, any>

  @ManyToOne(() => UserEntity, (u) => u.dataCards)
  @JoinColumn({ name: 'created_by' })
  createdBy: UserEntity
}
