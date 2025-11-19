/**
 * Create review request interface
 */
export interface ICreateReviewRequest {
  datasetId: number
  rating: number // 1-5
  comment: string
  user: any // Authenticated user
}

/**
 * Update review request interface
 */
export interface IUpdateReviewRequest {
  rating?: number
  comment?: string
}

/**
 * Review filter interface
 */
export interface IReviewFilter {
  datasetId?: number
  userId?: number
  page?: number
  limit?: number
}

