import { ChallengeLeaderboardEntry } from '@/models/entity/challengeLeaderboard.entity'
import { ChallengeOverview } from '@/models/entity/challengeOverview.entity'
import { ChallengeData } from '@/models/entity/challengeData.entity'
import { ChallengeDiscussionTopic } from '@/models/entity/challengeDiscussion.entity'
import { ChallengeSubmission } from '@/models/entity/challengeSubmission.entity'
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
  summary: string
  overviewParagraphs: string
  descriptionParagraphs: string
  evaluationCriteria: Array<{ title: string; weight?: string; description: string }>
  awards: { first: number; second: number; third: number }
  startDate: string
}

export interface ChallengeDataResources {
  datasetDescription?: string
  dataFields: Array<{ name: string; description: string }>
}


@Entity({ name: 'challenge' })
export class Challenge {
  @PrimaryColumn({ type: 'varchar', length: 120 })
  id: string

  @Column({ type: 'varchar', length: 255 })
  name: string

  @Column({ type: 'text' })
  description: string

  @Column({ name: 'problem_type', type: 'varchar', length: 50, nullable: true })
  problemType?: string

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

  @Column({ name: 'max_submissions', type: 'int', nullable: true })
  maxSubmissions?: number | null

  @Index('idx_challenge_status')
  @Column({ type: 'enum', enum: ChallengeStatus })
  status: ChallengeStatus

  @Column({ name: 'created_by', type: 'int', nullable: true })
  createdBy?: number

  @ManyToOne(() => UserEntity, { nullable: true })
  @JoinColumn({ name: 'created_by' })
  creator?: UserEntity

  @Column({ type: 'text', nullable: true })
  rule?: string | null

  @Column({ name: 'finalized_at', type: 'timestamp', nullable: true })
  finalizedAt?: Date | null

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date

  @OneToMany(() => ChallengeLeaderboardEntry, (entry) => entry.challenge, {
    cascade: false,
    eager: false
  })
  leaderboard: ChallengeLeaderboardEntry[]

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

  @OneToMany(() => ChallengeDiscussionTopic, (topic) => topic.challenge, {
    cascade: false,
    eager: false
  })
  discussionTopics: ChallengeDiscussionTopic[]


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
