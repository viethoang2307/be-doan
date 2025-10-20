import { Challenge } from '@/models/entity/challenge.entity'
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn
} from 'typeorm'

export type NotebookVisibility = 'all' | 'yours' | 'shared' | 'bookmarks'
export type NotebookSectionType = 'markdown' | 'code'
export type NotebookOutputFileType = 'csv' | 'zip' | 'png' | 'txt'
export type NotebookLogStatus = 'success' | 'running' | 'failed'
export type NotebookCommentReactionType = 'heart' | 'celebrate'

export interface NotebookItem {
  id: string
  title: string
  author: string
  updatedAt: string
  comments: number
  score?: string
  medal?: 'gold' | 'silver' | 'bronze'
  pinned?: boolean
  visibility: NotebookVisibility | NotebookVisibility[]
  avatarUrl?: string
  competition: string
}

export interface NotebookSection {
  id: string
  heading: string
  type: NotebookSectionType
  content: string
  language?: string
}

export interface NotebookDetail extends NotebookItem {
  views: string
  votes: string
  runtime: string
  language: string
  tags: string[]
  summary: string
  sections: NotebookSection[]
  collaborators: Array<{ name: string; role: string; avatarUrl?: string }>
}

export interface NotebookInputFile {
  name: string
  size: string
  type: 'text' | 'csv'
  isActive?: boolean
}

export interface NotebookInputDataset {
  name: string
  description: string
  size: string
}

export interface NotebookInputSummary {
  dataset: string
  totalSize: string
}

export interface NotebookOutputFileDetail {
  name: string
  size: string
  type: NotebookOutputFileType
  description: string
  updatedAt: string
}

export interface NotebookOutputDetail {
  description: string
  command: string
  destinationHint: string
  lastUpdated: string
  totalSize: string
  files: NotebookOutputFileDetail[]
}

export interface NotebookLogEntry {
  time: string
  step: number
  message: string
}

export interface NotebookLogsDetail {
  status: NotebookLogStatus
  statusMessage: string
  runtime: string
  accelerator: string
  environment: {
    name: string
    linkLabel?: string
    linkUrl?: string
  }
  outputSize: string
  downloadUrl?: string
  entries: NotebookLogEntry[]
}

export interface NotebookCommentReaction {
  type: NotebookCommentReactionType
  count: number
}

export interface NotebookComment {
  id: string
  author: {
    name: string
    avatarUrl?: string
  }
  postedAgo: string
  version: string
  content: string
  likes: number
  reactions?: NotebookCommentReaction[]
  isDeleted?: boolean
  replies?: NotebookComment[]
}

export interface NotebookCommentsDetail {
  total: number
  appreciationTotal: number
  comments: NotebookComment[]
}

@Entity({ name: 'challenge_notebook' })
@Index('idx_challenge_notebook_challenge', ['challengeId'])
export class ChallengeNotebook {
  @PrimaryColumn({ type: 'varchar', length: 120 })
  id: string

  @Column({ name: 'challenge_id', type: 'varchar', length: 120 })
  challengeId: string

  @ManyToOne(() => Challenge, (challenge) => challenge.notebooks, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'challenge_id', referencedColumnName: 'id' })
  challenge: Challenge

  @Column({ type: 'jsonb' })
  detail: NotebookDetail

  @Column({ name: 'input_summary', type: 'jsonb', nullable: true })
  inputSummary?: NotebookInputSummary | null

  @Column({ name: 'input_files', type: 'jsonb', nullable: true })
  inputFiles?: NotebookInputFile[] | null

  @Column({ name: 'input_datasets', type: 'jsonb', nullable: true })
  inputDatasets?: NotebookInputDataset[] | null

  @Column({ name: 'input_preview', type: 'text', nullable: true })
  inputPreview?: string | null

  @Column({ name: 'output_data', type: 'jsonb', nullable: true })
  outputData?: NotebookOutputDetail | null

  @Column({ name: 'logs_data', type: 'jsonb', nullable: true })
  logsData?: NotebookLogsDetail | null

  @Column({ name: 'comments_data', type: 'jsonb', nullable: true })
  commentsData?: NotebookCommentsDetail | null

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date
}
