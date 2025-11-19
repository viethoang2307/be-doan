import { buildResponse, createMetadata } from '@/exceptions/api'
import { except } from '@/exceptions/index'
import { FILTER } from '@/utils/constants/Constant'
import { Request, Response } from 'express'
import { inject, injectable } from 'tsyringe'
import { ICreateReviewRequest, IReviewFilter, IUpdateReviewRequest } from '../interfaces/review.interface'
import { ReviewService } from '../services/review.service'

@injectable()
export class ReviewController {
  constructor(
    @inject(ReviewService)
    private readonly reviewService: ReviewService
  ) {}

  public createReview = async (req: Request, res: Response) => {
    try {
      const body = req.body as Record<string, any>
      const user = (req as any).user

      if (!user) {
        throw new Error('User authentication required')
      }

      const createRequest: ICreateReviewRequest = {
        datasetId: Number.parseInt(body.datasetId, 10),
        rating: Number.parseInt(body.rating, 10),
        comment: body.comment,
        user: user
      }

      if (!createRequest.datasetId || Number.isNaN(createRequest.datasetId)) {
        throw new Error('datasetId is required and must be a valid number')
      }

      if (!createRequest.rating || Number.isNaN(createRequest.rating)) {
        throw new Error('rating is required and must be a valid number')
      }

      const review = await this.reviewService.createReview(createRequest)
      buildResponse(res, { data: review, message: 'Tao review thanh cong' })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Khong the tao review'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  public getReviewById = async (req: Request, res: Response) => {
    try {
      const id = Number.parseInt(req.params.id, 10)

      if (Number.isNaN(id)) {
        throw new Error('Invalid review ID')
      }

      const review = await this.reviewService.getReviewById(id)

      if (!review) {
        new except.NotFoundException(res, { message: 'Review not found' }).sendResponse()
        return
      }

      buildResponse(res, { data: review, message: 'Lay chi tiet review thanh cong' })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Khong the lay chi tiet review'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  public getReviews = async (req: Request, res: Response) => {
    try {
      const page = this.parsePositiveInteger(req.query.page as string, 'page', FILTER.FILTER.PAGE)
      const limit = this.parsePositiveInteger(req.query.limit as string, 'limit', FILTER.FILTER.LIMIT)

      const filter: IReviewFilter = {
        page,
        limit
      }

      if (req.query.datasetId) {
        const datasetId = Number.parseInt(req.query.datasetId as string, 10)
        if (!Number.isNaN(datasetId)) {
          filter.datasetId = datasetId
        }
      }

      if (req.query.userId) {
        const userId = Number.parseInt(req.query.userId as string, 10)
        if (!Number.isNaN(userId)) {
          filter.userId = userId
        }
      }

      const { reviews, total } = await this.reviewService.getReviews(filter)

      buildResponse(res, {
        data: reviews,
        message: 'Lay danh sach review thanh cong',
        meta: createMetadata({
          totalItems: total,
          itemCount: reviews.length,
          itemsPerPage: limit,
          currentPage: page
        })
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Khong the lay danh sach review'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  public updateReview = async (req: Request, res: Response) => {
    try {
      const id = Number.parseInt(req.params.id, 10)
      const user = (req as any).user

      if (!user) {
        throw new Error('User authentication required')
      }

      if (Number.isNaN(id)) {
        throw new Error('Invalid review ID')
      }

      const body = req.body as Record<string, any>
      const updateData: IUpdateReviewRequest = {}

      if (body.rating !== undefined) {
        updateData.rating = Number.parseInt(body.rating, 10)
        if (Number.isNaN(updateData.rating)) {
          throw new Error('rating must be a valid number')
        }
      }

      if (body.comment !== undefined) {
        updateData.comment = body.comment
      }

      if (Object.keys(updateData).length === 0) {
        throw new Error('At least one field (rating or comment) must be provided for update')
      }

      const review = await this.reviewService.updateReview(id, user.id, updateData)
      buildResponse(res, { data: review, message: 'Cap nhat review thanh cong' })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Khong the cap nhat review'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  public deleteReview = async (req: Request, res: Response) => {
    try {
      const id = Number.parseInt(req.params.id, 10)
      const user = (req as any).user

      if (!user) {
        throw new Error('User authentication required')
      }

      if (Number.isNaN(id)) {
        throw new Error('Invalid review ID')
      }

      await this.reviewService.deleteReview(id, user.id)
      buildResponse(res, { data: null, message: 'Xoa review thanh cong' })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Khong the xoa review'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  private parsePositiveInteger(value: string | undefined, fieldName: string, defaultValue: number): number {
    if (!value) {
      return defaultValue
    }

    const parsed = Number.parseInt(value, 10)
    if (Number.isNaN(parsed) || parsed < 1) {
      return defaultValue
    }

    return parsed
  }
}

