import {
  ChallengeSubmission,
  ChallengeSubmissionStatus
} from '@/models/entity/challengeSubmission.entity'
import { getChallengeSubmissionRepository } from '@/repository/challengeRepo/challenge.repository'
import { QueryFailedError } from 'typeorm'

export interface ChallengeSubmissionItem {
  id: string
  title: string
  status: ChallengeSubmissionStatus
  score?: string | null
  description?: string | null
  submittedAt: string
}

const FALLBACK_SUBMISSIONS_BY_CHALLENGE: Record<string, ChallengeSubmissionItem[]> = {
  'duong-dua-2025-vong-bu-pha': [
    {
      id: 'duong-dua-2025-vong-bu-pha-final-ensemble',
      title: 'Final ensemble submission',
      status: 'success',
      score: '0.91234',
      description: 'Ensembled three tuned models for the final round to squeeze out extra lift.',
      submittedAt: 'Submitted 18 hours ago'
    },
    {
      id: 'duong-dua-2025-vong-bu-pha-feature-updates',
      title: 'Feature store refresh run',
      status: 'success',
      score: '0.90512',
      description: 'Refreshed feature store snapshots and retrained the LightGBM pipeline.',
      submittedAt: 'Submitted 1 day ago'
    },
    {
      id: 'duong-dua-2025-vong-bu-pha-runtime-timeout',
      title: 'Pipeline timed out at validation',
      status: 'error',
      description: 'Pipeline stopped at evaluation after exceeding the 30 minute time budget.',
      submittedAt: 'Submitted 2 days ago'
    },
    {
      id: 'duong-dua-2025-vong-bu-pha-first-baseline',
      title: 'Baseline submission - logistic regression',
      status: 'success',
      score: '0.87211',
      description: 'Baseline logistic regression with normalized numeric features.',
      submittedAt: 'Submitted 4 days ago'
    }
  ],
  'private-ml-sprint': [
    {
      id: 'private-ml-sprint-vit-large-v1',
      title: 'Vision Transformer fine-tuned checkpoint',
      status: 'success',
      score: '0.98213',
      description: 'Fine-tuned ViT-L/16 with heavy augmentations and cosine decay schedule.',
      submittedAt: 'Submitted 3 hours ago'
    },
    {
      id: 'private-ml-sprint-catboost-ensemble',
      title: 'CatBoost + XGBoost stacked ensemble',
      status: 'success',
      score: '0.97844',
      description: 'Stacked tree-based models with Bayesian tuned meta learner for stability.',
      submittedAt: 'Submitted 9 hours ago'
    },
    {
      id: 'private-ml-sprint-runtime-timeout',
      title: 'Training pipeline timed out',
      status: 'error',
      description: 'Spot instance reclaimed during validation; rerun scheduled on reserved node.',
      submittedAt: 'Submitted 1 day ago'
    },
    {
      id: 'private-ml-sprint-baseline',
      title: 'Starter baseline notebook',
      status: 'success',
      score: '0.95102',
      description: 'Baseline logistic regression with standard feature normalization.',
      submittedAt: 'Submitted 2 days ago'
    }
  ]
}

const toSubmissionItem = (submission: ChallengeSubmission): ChallengeSubmissionItem => ({
  id: submission.submissionId ?? String(submission.id),
  title: submission.title,
  status: submission.status,
  score: submission.score ?? null,
  description: submission.description ?? null,
  submittedAt: submission.submittedAt
})

export class ChallengeSubmissionService {
  public async listSubmissions(
    challengeId: string,
    sortBy: 'recent' | 'oldest' | 'score_high' | 'score_low' = 'recent',
    userId?: number
  ): Promise<ChallengeSubmissionItem[]> {
    const repository = getChallengeSubmissionRepository()
    try {
      let order: Record<string, 'ASC' | 'DESC'> = {}
      
      switch (sortBy) {
        case 'recent':
          order = { createdAt: 'DESC' }
          break
        case 'oldest':
          order = { createdAt: 'ASC' }
          break
        case 'score_high':
          order = { score: 'DESC' }
          break
        case 'score_low':
          order = { score: 'ASC' }
          break
        default:
          order = { createdAt: 'DESC' }
      }

      // Fetch all submissions
      const allSubmissions = await repository.find({
        where: { challengeId },
        order
      })

      // Filter by userId if provided (extract userId from submissionId pattern: challengeId-sub-userId-timestamp)
      let submissions = allSubmissions
      if (userId !== undefined) {
        submissions = allSubmissions.filter(sub => {
          const match = sub.submissionId.match(/-sub-(\d+)-/)
          return match && match[1] === String(userId)
        })
      }

      if (submissions.length) {
        const items = submissions.map(toSubmissionItem)
        // Handle score sorting with nulls last
        if (sortBy === 'score_high' || sortBy === 'score_low') {
          return this.sortByScore(items, sortBy === 'score_high')
        }
        return items
      }

      // Return empty array if filtering by user and no submissions found, otherwise return fallback
      if (userId !== undefined) {
        return []
      }

      return this.getFallback(challengeId, sortBy)
    } catch (error) {
      if (error instanceof QueryFailedError) {
        const driverError = error.driverError as { code?: string }
        if (driverError?.code === '42P01' || driverError?.code === '42703') {
          return this.getFallback(challengeId, sortBy)
        }
      }

      throw error
    }
  }

  private sortByScore(items: ChallengeSubmissionItem[], descending: boolean): ChallengeSubmissionItem[] {
    return items.sort((a, b) => {
      const scoreA = a.score ? parseFloat(a.score) : null
      const scoreB = b.score ? parseFloat(b.score) : null
      
      // Handle nulls - put them at the end
      if (scoreA === null && scoreB === null) return 0
      if (scoreA === null) return 1
      if (scoreB === null) return -1
      
      // Sort by score
      if (descending) {
        return scoreB - scoreA
      } else {
        return scoreA - scoreB
      }
    })
  }

  private getFallback(challengeId: string, sortBy: 'recent' | 'oldest' | 'score_high' | 'score_low' = 'recent'): ChallengeSubmissionItem[] {
    const items = FALLBACK_SUBMISSIONS_BY_CHALLENGE[challengeId] ?? []
    
    // Sort fallback data
    switch (sortBy) {
      case 'recent':
        // Already sorted by recent in fallback data
        return items
      case 'oldest':
        return [...items].reverse()
      case 'score_high':
        return this.sortByScore([...items], true)
      case 'score_low':
        return this.sortByScore([...items], false)
      default:
        return items
    }
  }

  public async createSubmission(
    challengeId: string,
    userId: number,
    title: string,
    description: string | null,
    filePaths: string
  ): Promise<ChallengeSubmission> {
    const repository = getChallengeSubmissionRepository()
    
    // Generate unique submission ID
    const timestamp = Date.now()
    const submissionId = `${challengeId}-sub-${userId}-${timestamp}`
    
    const submission = repository.create({
      challengeId,
      submissionId,
      title,
      description,
      filePaths,
      status: 'success', // Default to success; can be updated after evaluation
      score: null, // Score will be calculated later
      submittedAt: new Date().toLocaleString('vi-VN')
    })
    
    await repository.save(submission)
    return submission
  }

  public async updateSubmissionScore(
    submissionId: number,
    score: string | null,
    status: ChallengeSubmissionStatus
  ): Promise<void> {
    const repository = getChallengeSubmissionRepository()
    await repository.update(submissionId, { score, status })
  }
}
