import { Challenge } from '@/models/entity/challenge.entity'
import { UserEntity } from '@/models/entity/user.entity'
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
  UpdateDateColumn
} from 'typeorm'
import { ChallengeDiscussionComment } from './challengeDiscussionComment.entity'

export interface ChallengeDiscussionUser {
  id?: number
  name: string
  avatarUrl?: string
  roleBadge?: string
  roleVariant?: 'default' | 'outline'
}

export interface ChallengeDiscussionReaction {
  label: string
  count: number
  emoji: string
}

export interface ChallengeDiscussionCommentData {
  id: string
  author: ChallengeDiscussionUser
  postedAgo: string
  content: string
  likes: number
  upvotedBy?: number[]
  replies?: ChallengeDiscussionCommentData[]
  createdAt?: Date
}

@Entity({ name: 'challenge_discussion_topic' })
export class ChallengeDiscussionTopic {
  @PrimaryColumn({ type: 'varchar', length: 120 })
  id: string

  @Column({ name: 'challenge_id', type: 'varchar', length: 120 })
  challengeId: string

  @ManyToOne(() => Challenge, (challenge) => challenge.discussionTopics, {
    onDelete: 'CASCADE'
  })
  @JoinColumn({ name: 'challenge_id', referencedColumnName: 'id' })
  challenge: Challenge

  @Column({ type: 'text' })
  title: string

  @Column({ name: 'created_by', type: 'integer', nullable: true })
  createdBy?: number | null

  @ManyToOne(() => UserEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'created_by', referencedColumnName: 'id' })
  authorUser?: UserEntity | null

  @Column({ name: 'comment_count', type: 'integer', default: 0 })
  commentCount: number

  @Column({ type: 'integer', default: 0 })
  votes: number

  @Column({ name: 'upvoted_by', type: 'jsonb', default: () => "'[]'::jsonb" })
  upvotedBy: number[]

  @Column({ type: 'text', nullable: true })
  body?: string | null

  @OneToMany(() => ChallengeDiscussionComment, (comment) => comment.topic, {
    cascade: true
  })
  commentEntries: ChallengeDiscussionComment[]

  // Runtime property for API responses (mapped from authorUser)
  author?: ChallengeDiscussionUser

  // Runtime property for API responses (loaded from commentEntries)
  comments?: ChallengeDiscussionCommentData[]

  owned?: boolean

  bookmarked?: boolean

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date
}
