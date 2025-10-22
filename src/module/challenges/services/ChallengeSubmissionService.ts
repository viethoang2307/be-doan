import {
  ChallengeSubmission,
  ChallengeSubmissionStatus
} from '@/models/entity/challengeSubmission.entity'
import { getChallengeSubmissionRepository } from '@/repository/repository'
import { QueryFailedError } from 'typeorm'

export interface ChallengeSubmissionItem {
  id: string
  title: string
  status: ChallengeSubmissionStatus
  score?: string | null
  description?: string | null
  submittedAt: string
}

const FALLBACK_SUBMISSIONS: ChallengeSubmissionItem[] = [
  {
    id: 'duong-dua-2025-vong-bu-pha-final-ensemble',
    title: 'Final ensemble submission',
    status: 'success',
    score: '0.91234',
    description: 'Kết quả ensemble từ 3 mô hình đạt điểm cao nhất sau vòng tuning cuối.',
    submittedAt: 'Submitted 18 hours ago'
  },
  {
    id: 'duong-dua-2025-vong-bu-pha-feature-updates',
    title: 'Feature store refresh run',
    status: 'success',
    score: '0.90512',
    description: 'Cập nhật feature store và tái huấn luyện mô hình LightGBM.',
    submittedAt: 'Submitted 1 day ago'
  },
  {
    id: 'duong-dua-2025-vong-bu-pha-runtime-timeout',
    title: 'Pipeline timed out at validation',
    status: 'error',
    description: 'Quy trình dừng lại ở bước evaluate do giới hạn thời gian 30 phút.',
    submittedAt: 'Submitted 2 days ago'
  },
  {
    id: 'duong-dua-2025-vong-bu-pha-first-baseline',
    title: 'Baseline submission - logistic regression',
    status: 'success',
    score: '0.87211',
    description: 'Bài nộp baseline dùng logistic regression và chuẩn hóa đặc trưng.',
    submittedAt: 'Submitted 4 days ago'
  }
] as ChallengeSubmissionItem[]

const toSubmissionItem = (submission: ChallengeSubmission): ChallengeSubmissionItem => ({
  id: submission.submissionId ?? String(submission.id),
  title: submission.title,
  status: submission.status,
  score: submission.score ?? null,
  description: submission.description ?? null,
  submittedAt: submission.submittedAt
})

export class ChallengeSubmissionService {
  public async listSubmissions(challengeId: string): Promise<ChallengeSubmissionItem[]> {
    const repository = getChallengeSubmissionRepository()
    try {
      const submissions = await repository.find({
        where: { challengeId },
        order: { createdAt: 'DESC' }
      })

      if (submissions.length) {
        return submissions.map(toSubmissionItem)
      }

      return this.getFallback(challengeId)
    } catch (error) {
      if (error instanceof QueryFailedError) {
        const driverError = error.driverError as { code?: string }
        if (driverError?.code === '42P01' || driverError?.code === '42703') {
          return this.getFallback(challengeId)
        }
      }

      throw error
    }
  }

  private getFallback(challengeId: string): ChallengeSubmissionItem[] {
    if (challengeId === 'duong-dua-2025-vong-bu-pha') {
      return FALLBACK_SUBMISSIONS
    }
    return []
  }
}
