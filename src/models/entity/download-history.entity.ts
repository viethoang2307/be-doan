import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { DatasetEntity } from './dataset.entity'
import { UserEntity } from './user.entity'

@Entity('download_history')
export class DownloadHistoryEntity extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number

  @ManyToOne(() => UserEntity, (u) => u.download_history)
  @JoinColumn({ name: 'user_id' })
  user: UserEntity

  @ManyToOne(() => DatasetEntity, (d) => d.download_history)
  @JoinColumn({ name: 'dataset_id' })
  dataset: DatasetEntity

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  downloaded_at: Date
}
