import { buildResponse } from '@/exceptions/api'
import { except } from '@/exceptions'
import { WishlistService } from '@/module/wishlist/services/wishlist.service'
import { HTTP_STATUS } from '@/utils/constants/Constant'
import { Request, Response } from 'express'
import { inject, injectable } from 'tsyringe'

@injectable()
export class WishlistController {
  constructor(
    @inject(WishlistService)
    private readonly wishlistService: WishlistService
  ) {}

  public getWishlist = async (req: Request, res: Response) => {
    try {
      const userId = this.getAuthenticatedUserId(req)
      const wishlist = await this.wishlistService.getWishlist(userId)
      buildResponse(res, { data: wishlist, message: 'Lay danh sach wishlist thanh cong' })
    } catch (error) {
      this.handleError(res, error, 'Khong the lay danh sach wishlist')
    }
  }

  public addToWishlist = async (req: Request, res: Response) => {
    try {
      const userId = this.getAuthenticatedUserId(req)
      const datasetId = this.parseDatasetId(req.body.datasetId)

      const dataset = await this.wishlistService.addToWishlist(userId, datasetId)
      buildResponse(res, { data: dataset, message: 'Them dataset vao wishlist thanh cong' })
    } catch (error) {
      this.handleError(res, error, 'Khong the them dataset vao wishlist')
    }
  }

  public removeFromWishlist = async (req: Request, res: Response) => {
    try {
      const userId = this.getAuthenticatedUserId(req)
      const datasetId = this.parseDatasetId(req.params.datasetId)

      await this.wishlistService.removeFromWishlist(userId, datasetId)
      buildResponse(res, { data: null, message: 'Xoa dataset khoi wishlist thanh cong' })
    } catch (error) {
      this.handleError(res, error, 'Khong the xoa dataset khoi wishlist')
    }
  }

  private getAuthenticatedUserId(req: Request): number {
    const userId = (req as any).user?.id
    if (!userId) {
      throw this.buildError('Authentication required', HTTP_STATUS.UNAUTHORIZED)
    }
    return Number(userId)
  }

  private parseDatasetId(value: unknown): number {
    const parsed = Number(value)
    if (!value || Number.isNaN(parsed) || parsed <= 0) {
      throw this.buildError('datasetId must be a positive number')
    }
    return parsed
  }

  private handleError(res: Response, error: unknown, fallbackMessage: string) {
    const message = error instanceof Error ? error.message : fallbackMessage
    const statusCode = (error as any)?.statusCode

    if (statusCode === HTTP_STATUS.UNAUTHORIZED) {
      new except.UnauthorizedException(res, { message }).sendResponse()
      return
    }

    if (statusCode === HTTP_STATUS.NOT_FOUND) {
      new except.NotFoundException(res, { message }).sendResponse()
      return
    }

    new except.BadRequestException(res, { message }).sendResponse()
  }

  private buildError(message: string, statusCode: number = HTTP_STATUS.BAD_REQUEST): Error & { statusCode: number } {
    const error = new Error(message) as Error & { statusCode: number }
    error.statusCode = statusCode
    return error
  }
}
