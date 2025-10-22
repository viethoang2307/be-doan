import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm'
import { BaseEntity } from '../base.entity'
import { QuestionEntity } from './question.entity'

@Entity('question_links')
export class QuestionLinkEntity extends BaseEntity {
  @Column({ type: 'bigint' })
  srcQuestionId: number

  @Column({ type: 'bigint' })
  dstQuestionId: number

  @Column({ type: 'enum', enum: ['depends', 'derived_from'] })
  linkType: string

  @ManyToOne(() => QuestionEntity, (q) => q.linksSrc)
  @JoinColumn({ name: 'srcQuestionId' })
  srcQuestion: QuestionEntity

  @ManyToOne(() => QuestionEntity, (q) => q.linksDst)
  @JoinColumn({ name: 'dstQuestionId' })
  dstQuestion: QuestionEntity
}
