import { ChallengeDiscussionTopic } from '@/models/entity/challengeDiscussion.entity'
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from 'typeorm'

export interface ChallengeDiscussionUser {
  id?: number
  name: string
  avatarUrl?: string
  roleBadge?: string
  roleVariant?: 'default' | 'outline'
}

@Entity({ name: 'challenge_discussion_comment' })
@Index('idx_challenge_discussion_comment_topic', ['topicId'])
@Index('idx_challenge_discussion_comment_parent', ['parentCommentId'])
export class ChallengeDiscussionComment {
  @PrimaryGeneratedColumn()
  id: number

  @Column({ name: 'topic_id', type: 'varchar', length: 120 })
  topicId: string

  @ManyToOne(() => ChallengeDiscussionTopic, (topic) => topic.commentEntries, {
    onDelete: 'CASCADE'
  })
  @JoinColumn({ name: 'topic_id', referencedColumnName: 'id' })
  topic: ChallengeDiscussionTopic

  @Column({ name: 'challenge_id', type: 'varchar', length: 120 })
  challengeId: string

  @Column({ name: 'parent_comment_id', type: 'integer', nullable: true })
  parentCommentId?: number | null

  @ManyToOne(() => ChallengeDiscussionComment, (comment) => comment.replies, {
    onDelete: 'CASCADE',
    nullable: true
  })
  @JoinColumn({ name: 'parent_comment_id', referencedColumnName: 'id' })
  parentComment?: ChallengeDiscussionComment | null

  @Column({ type: 'jsonb' })
  author: ChallengeDiscussionUser

  @Column({ name: 'created_by', type: 'integer', nullable: true })
  createdBy?: number | null

  @Column({ type: 'text' })
  content: string

  @Column({ type: 'integer', default: 0 })
  likes: number

  @Column({ name: 'upvoted_by', type: 'jsonb', default: () => "'[]'::jsonb" })
  upvotedBy: number[]

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date

  replies?: ChallengeDiscussionComment[]
}



