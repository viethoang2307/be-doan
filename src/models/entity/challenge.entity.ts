import { ChallengeLeaderboardEntry } from '@/models/entity/challengeLeaderboard.entity'
import { ChallengeNotebook } from '@/models/entity/challengeNotebook.entity'
import { ChallengeOverview } from '@/models/entity/challengeOverview.entity'
import { ChallengeData } from '@/models/entity/challengeData.entity'
import { ChallengeCodeMeta } from '@/models/entity/challengeCode.entity'
import { ChallengeModelMeta } from '@/models/entity/challengeModel.entity'
import { ChallengeDiscussionTopic } from '@/models/entity/challengeDiscussion.entity'
import { ChallengeSubmission } from '@/models/entity/challengeSubmission.entity'
import { ChallengeRules } from '@/models/entity/challengeRules.entity'
import { ChallengeEvaluationCriterion } from '@/models/entity/challengeEvaluationCriterion.entity'
import { ChallengeDataFile } from '@/models/entity/challengeDataFile.entity'
import { ChallengeParticipant } from '@/models/entity/challengeParticipant.entity'
import { UserEntity } from '@/models/entity/user.entity'
import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, OneToMany, PrimaryColumn, UpdateDateColumn } from 'typeorm'

export enum ChallengeStatus {
  ONGOING = 'ongoing',
  UPCOMING = 'upcoming',
  ENDED = 'ended'
}

export interface ChallengeOverviewContent {
  tagline: string
  summary: string
  overviewParagraphs: string[]
  descriptionParagraphs: string[]
  evaluationCriteria: Array<{ title: string; weight?: string; description: string }>
  awards: { first: number; second: number; third: number }
  host: string
  prizePool: string
  startDate: string
}

export interface ChallengeDataResources {
  datasetDescription?: string
  datasetFiles: Array<{
    name: string
    description: string
    filePath?: string
    fileSize?: number | null
    fileType?: string | null
  }>
  dataFields: Array<{ name: string; description: string }>
  dataExplorerFiles: Array<{ name: string; type: string; size: string }>
  summary: Array<{ label: string; value: string }>
  metadata: Array<{ label: string; value: string; href?: string }>
  banner?: { title: string; description: string; buttonLabel: string }
  actions?: { joinLabel?: string; downloadAllLabel?: string }
}

export interface ChallengeRulesContent {
  description: string
}

@Entity({ name: 'challenge' })
export class Challenge {
  @PrimaryColumn({ type: 'varchar', length: 120 })
  id: string

  @Column({ type: 'varchar', length: 255 })
  name: string

  @Column({ type: 'text' })
  description: string

  @Column({ type: 'varchar', length: 255 })
  organizer: string

  @Column({ type: 'varchar', length: 255, nullable: true })
  phase?: string

  @Column({ name: 'banner_image', type: 'text', nullable: true })
  bannerImage?: string

  @Column({ type: 'text', nullable: true })
  logo?: string

  @Column({ type: 'text', array: true, default: () => 'ARRAY[]::text[]' })
  tags: string[]

  @Column({ name: 'start_date', type: 'date', nullable: true })
  startDate?: string

  @Index('idx_challenge_end_date')
  @Column({ name: 'end_date', type: 'date', nullable: true })
  endDate?: string

  @Index('idx_challenge_status')
  @Column({ type: 'enum', enum: ChallengeStatus })
  status: ChallengeStatus

  @Index('idx_challenge_is_featured')
  @Column({ name: 'is_featured', type: 'boolean', default: false })
  isFeatured: boolean

  @Column({ name: 'created_by', type: 'int', nullable: true })
  createdBy?: number

  @ManyToOne(() => UserEntity, { nullable: true })
  @JoinColumn({ name: 'created_by' })
  creator?: UserEntity

  @Column({ name: 'overview_content', type: 'jsonb', nullable: true })
  overviewContent?: ChallengeOverviewContent | null

  @Column({ name: 'data_resources', type: 'jsonb', nullable: true })
  dataResources?: ChallengeDataResources | null

  @Column({ name: 'rules_content', type: 'jsonb', nullable: true })
  rulesContent?: ChallengeRulesContent | null

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date

  @OneToMany(() => ChallengeLeaderboardEntry, (entry) => entry.challenge, {
    cascade: false,
    eager: false
  })
  leaderboard: ChallengeLeaderboardEntry[]

  @OneToMany(() => ChallengeNotebook, (notebook) => notebook.challenge, {
    cascade: false,
    eager: false
  })
  notebooks: ChallengeNotebook[]

  @OneToMany(() => ChallengeOverview, (overview) => overview.challenge, {
    cascade: false,
    eager: false
  })
  overviewEntries: ChallengeOverview[]

  @OneToMany(() => ChallengeData, (data) => data.challenge, {
    cascade: false,
    eager: false
  })
  dataEntries: ChallengeData[]

  @OneToMany(() => ChallengeCodeMeta, (code) => code.challenge, {
    cascade: false,
    eager: false
  })
  codeEntries: ChallengeCodeMeta[]

  @OneToMany(() => ChallengeModelMeta, (model) => model.challenge, {
    cascade: false,
    eager: false
  })
  modelEntries: ChallengeModelMeta[]

  @OneToMany(() => ChallengeDiscussionTopic, (topic) => topic.challenge, {
    cascade: false,
    eager: false
  })
  discussionTopics: ChallengeDiscussionTopic[]

  @OneToMany(() => ChallengeRules, (rules) => rules.challenge, {
    cascade: false,
    eager: false
  })
  rulesEntries: ChallengeRules[]

  @OneToMany(() => ChallengeSubmission, (submission) => submission.challenge, {
    cascade: false,
    eager: false
  })
  submissions: ChallengeSubmission[]

  @OneToMany(() => ChallengeEvaluationCriterion, (criterion) => criterion.challenge, {
    cascade: false,
    eager: false
  })
  evaluationCriteria: ChallengeEvaluationCriterion[]

  @OneToMany(() => ChallengeDataFile, (dataFile) => dataFile.challenge, {
    cascade: false,
    eager: false
  })
  dataFiles: ChallengeDataFile[]

  @OneToMany(() => ChallengeParticipant, (participant) => participant.challenge, {
    cascade: false,
    eager: false
  })
  participants: ChallengeParticipant[]
}
