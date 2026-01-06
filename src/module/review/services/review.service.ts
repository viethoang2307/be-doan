import { ReviewEntity } from '@/models/entity/review.entity'
import { datasetRepository } from '@/repository/datasetRepo/dataset.repository'
import { orderRepository } from '@/repository/orderRepo/order.repository'
import { reviewRepository } from '@/repository/reviewRepo/review.repository'
import { FILTER } from '@/utils/constants/Constant'
import { injectable } from 'tsyringe'
import { ICreateReviewRequest, IReviewFilter, IUpdateReviewRequest } from '../interfaces/review.interface'

@injectable()
export class ReviewService {
  public async createReview(request: ICreateReviewRequest): Promise<ReviewEntity> {
    const user = request.user
    if (!user || !user.id) {
      throw new Error('User is required to create a review')
    }

    if (request.rating < 1 || request.rating > 5) {
      throw new Error('Rating must be between 1 and 5')
    }

    if (!request.comment || request.comment.trim() === '') {
      throw new Error('Comment is required')
    }

    const paidOrder = await orderRepository.findOne({
      where: {
        buyer: { id: user.id },
        dataset: { id: request.datasetId },
        status: 'PAID'
      }
    })

    if (!paidOrder) {
      throw new Error('You can only review datasets that you have purchased (order status must be PAID)')
    }

    const existingReview = await reviewRepository.findOne({
      where: {
        user_id: user.id,
        dataset_id: request.datasetId
      }
    })

    if (existingReview) {
      throw new Error('You have already reviewed this dataset. Use update endpoint to modify your review.')
    }

    const newReview = reviewRepository.create({
      user_id: user.id,
      dataset_id: request.datasetId,
      rating: request.rating,
      comment: request.comment.trim()
    })

    const savedReview = await reviewRepository.save(newReview)

    const review = await reviewRepository.findOne({
      where: { id: savedReview.id },
      relations: ['user', 'dataset']
    })

    return review || savedReview
  }

  public async getReviewById(id: number): Promise<ReviewEntity | null> {
    return await reviewRepository.findOne({
      where: { id },
      relations: ['user', 'dataset']
    })
  }

  public async getReviews(filter: IReviewFilter): Promise<{ reviews: ReviewEntity[]; total: number }> {
    const page = filter.page || FILTER.FILTER.PAGE
    const limit = filter.limit || FILTER.FILTER.LIMIT
    const skip = (page - 1) * limit

    const queryBuilder = reviewRepository
      .createQueryBuilder('review')
      .leftJoinAndSelect('review.user', 'user')
      .leftJoinAndSelect('review.dataset', 'dataset')

    if (filter.datasetId) {
      queryBuilder.andWhere('review.dataset_id = :datasetId', { datasetId: filter.datasetId })
    }

    if (filter.userId) {
      queryBuilder.andWhere('review.user_id = :userId', { userId: filter.userId })
    }

    const total = await queryBuilder.getCount()

    const reviews = await queryBuilder.orderBy('review.created_at', 'DESC').skip(skip).take(limit).getMany()

    return { reviews, total }
  }

  public async updateReview(reviewId: number, userId: number, updateData: IUpdateReviewRequest): Promise<ReviewEntity> {
    const review = await reviewRepository.findOne({
      where: { id: reviewId }
    })

    if (!review) {
      throw new Error('Review not found')
    }

    if (review.user_id !== userId) {
      throw new Error('You can only update your own reviews')
    }

    if (updateData.rating !== undefined) {
      if (updateData.rating < 1 || updateData.rating > 5) {
        throw new Error('Rating must be between 1 and 5')
      }
      review.rating = updateData.rating
    }

    if (updateData.comment !== undefined) {
      if (updateData.comment.trim() === '') {
        throw new Error('Comment cannot be empty')
      }
      review.comment = updateData.comment.trim()
    }

    const updatedReview = await reviewRepository.save(review)

    const finalReview = await reviewRepository.findOne({
      where: { id: updatedReview.id },
      relations: ['user', 'dataset']
    })

    return finalReview || updatedReview
  }

  public async deleteReview(reviewId: number, userId: number): Promise<boolean> {
    const review = await reviewRepository.findOne({
      where: { id: reviewId }
    })

    if (!review) {
      throw new Error('Review not found')
    }

    if (review.user_id !== userId) {
      throw new Error('You can only delete your own reviews')
    }

    await reviewRepository.remove(review)

    return true
  }
}
