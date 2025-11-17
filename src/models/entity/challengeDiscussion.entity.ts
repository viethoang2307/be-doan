import { Challenge } from '@/models/entity/challenge.entity'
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

export type ChallengeDiscussionBodyBlockType = 'paragraph' | 'heading' | 'link'

export interface ChallengeDiscussionBodyBlock {
  type: ChallengeDiscussionBodyBlockType
  content: string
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

  @Column({ type: 'jsonb' })
  author: ChallengeDiscussionUser

  @Column({ name: 'created_by', type: 'integer', nullable: true })
  createdBy?: number | null

  @Column({ type: 'text' })
  meta: string

  @Column({ name: 'comment_count', type: 'integer', default: 0 })
  commentCount: number

  @Column({ type: 'integer', default: 0 })
  votes: number

  @Column({ type: 'boolean', default: false })
  pinned: boolean

  @Column({ name: 'posted_ago', type: 'text', nullable: true })
  postedAgo?: string | null

  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  body: ChallengeDiscussionBodyBlock[]

  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  reactions: ChallengeDiscussionReaction[]

  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  comments: ChallengeDiscussionCommentData[]

  @OneToMany(() => ChallengeDiscussionComment, (comment) => comment.topic, {
    cascade: true
  })
  commentEntries: ChallengeDiscussionComment[]

  owned?: boolean

  bookmarked?: boolean

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date
}
