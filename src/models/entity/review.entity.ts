import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm'
import { UserEntity } from './user.entity'
import { DatasetEntity } from './dataset.entity'

@Entity('reviews')
export class ReviewEntity {
  @PrimaryGeneratedColumn()
  id: number

  @Column({ type: 'int' })
  user_id: number

  @Column({ type: 'int' })
  dataset_id: number

  @Column({ type: 'int' })
  rating: number

  @Column({ type: 'text' })
  comment: string

  @CreateDateColumn()
  created_at: Date

  @ManyToOne(() => UserEntity, (u) => u.reviews)
  @JoinColumn({ name: 'user_id' })
  user: UserEntity

  @ManyToOne(() => DatasetEntity, (d) => d.reviews)
  @JoinColumn({ name: 'dataset_id' })
  dataset: DatasetEntity
}
