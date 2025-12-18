import { buildResponse, createMetadata } from '@/exceptions/api'
import { except } from '@/exceptions/index'
import { IDatasetFilter } from '@/module/dataset/interfaces/dataset.interface'
import { DatasetService, ICreateDatasetRequest } from '@/module/dataset/services/dataset.service'
import { IUpdateDataset } from '@/types/index'
import { FILTER } from '@/utils/constants/Constant'
import { Request, Response } from 'express'
import { inject, injectable } from 'tsyringe'

type DatasetUploadFiles = {
  datasetFile?: Express.Multer.File[]
  testDatasetFile?: Express.Multer.File[]
  thumbnail?: Express.Multer.File[]
}

@injectable()
export class DatasetController {
  constructor(
    @inject(DatasetService)
    private readonly datasetService: DatasetService
  ) {}

  public createDataset = async (req: Request, res: Response) => {
    try {
      const files = (req.files as DatasetUploadFiles) || {}
      const body = req.body as Record<string, any>
      const user = (req as any).user

      // Validate authentication
      if (!user) {
        throw new Error('User authentication required')
      }

      // Parse tags - support both array and comma-separated string
      let tags: string[] | undefined
      if (body.tags) {
        if (Array.isArray(body.tags)) {
          tags = body.tags
        } else if (typeof body.tags === 'string') {
          // Support comma-separated string
          tags = body.tags
            .split(',')
            .map((tag: string) => tag.trim())
            .filter((tag: string) => tag.length > 0)
        }
      }

      // Build request for service
      const createRequest: ICreateDatasetRequest = {
        name: body.name,
        description: body.description,
        price: body.price,
        license: body.license,
        terms: body.terms,
        visibility: body.visibility,
        tags: tags,
        user: user,
        datasetFile: files.datasetFile?.[0],
        testDatasetFile: files.testDatasetFile?.[0],
        thumbnailFile: files.thumbnail?.[0]
      }

      // Service handles all logic: validation, upload, transaction
      const dataset = await this.datasetService.createDataset(createRequest)
      buildResponse(res, { data: dataset, message: 'Tao dataset thanh cong' })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Khong the tao dataset'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  public getAllDatasets = async (req: Request, res: Response) => {
    try {
      // Check if any filter parameters are provided
      const hasFilters =
        req.query.format ||
        req.query.time ||
        req.query.minPrice ||
        req.query.maxPrice ||
        req.query.minRating ||
        req.query.minSize ||
        req.query.maxSize ||
        req.query.type ||
        req.query.tagIds

      if (hasFilters) {
        // Use filter method
        return this.filterDatasets(req, res)
      }

      // Use original method without filters
      const page = this.parsePositiveInteger(req.query.page as string, 'page', FILTER.FILTER.PAGE)
      const limit = this.parsePositiveInteger(req.query.limit as string, 'limit', FILTER.FILTER.LIMIT)

      const { datasets, total } = await this.datasetService.getActiveDatasets(page, limit)
      buildResponse(res, {
        data: datasets,
        message: 'Lay danh sach dataset thanh cong',
        meta: createMetadata({
          totalItems: total,
          itemCount: datasets.length,
          itemsPerPage: limit,
          currentPage: page
        })
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Khong the lay danh sach dataset'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  public filterDatasets = async (req: Request, res: Response) => {
    try {
      const page = this.parsePositiveInteger(req.query.page as string, 'page', FILTER.FILTER.PAGE)
      const limit = this.parsePositiveInteger(req.query.limit as string, 'limit', FILTER.FILTER.LIMIT)

      // Parse filter parameters
      const filter: IDatasetFilter = {
        page,
        limit
      }

      // Parse format (can be array or single value)
      if (req.query.format) {
        if (Array.isArray(req.query.format)) {
          filter.format = req.query.format as string[]
        } else {
          filter.format = [req.query.format as string]
        }
      }

      // Parse time filter
      if (req.query.time) {
        const timeValue = req.query.time as string
        if (['all', 'today', 'this_week', 'this_month', 'this_year'].includes(timeValue)) {
          filter.time = timeValue as 'all' | 'today' | 'this_week' | 'this_month' | 'this_year'
        }
      }

      // Parse price range
      if (req.query.minPrice) {
        const minPrice = Number.parseFloat(req.query.minPrice as string)
        if (!Number.isNaN(minPrice)) {
          filter.minPrice = minPrice
        }
      }
      if (req.query.maxPrice) {
        const maxPrice = Number.parseFloat(req.query.maxPrice as string)
        if (!Number.isNaN(maxPrice)) {
          filter.maxPrice = maxPrice
        }
      }

      // Parse minimum rating
      if (req.query.minRating) {
        const minRating = Number.parseFloat(req.query.minRating as string)
        if (!Number.isNaN(minRating)) {
          filter.minRating = minRating
        }
      }

      // Parse size range (in MB)
      if (req.query.minSize) {
        const minSize = Number.parseFloat(req.query.minSize as string)
        if (!Number.isNaN(minSize)) {
          filter.minSize = minSize
        }
      }
      if (req.query.maxSize) {
        const maxSize = Number.parseFloat(req.query.maxSize as string)
        if (!Number.isNaN(maxSize)) {
          filter.maxSize = maxSize
        }
      }

      // Parse type (free or paid)
      if (req.query.type) {
        const typeValue = req.query.type as string
        if (typeValue === 'free' || typeValue === 'paid') {
          filter.type = typeValue
        }
      }

      // Parse tagIds (can be array or single value, comma-separated string)
      if (req.query.tagIds) {
        if (Array.isArray(req.query.tagIds)) {
          filter.tagIds = (req.query.tagIds as string[])
            .map((id) => Number.parseInt(id, 10))
            .filter((id) => !Number.isNaN(id))
        } else {
          const tagIdsStr = req.query.tagIds as string
          // Support comma-separated string or single value
          const tagIdsArray = tagIdsStr.split(',').map((id) => id.trim())
          filter.tagIds = tagIdsArray.map((id) => Number.parseInt(id, 10)).filter((id) => !Number.isNaN(id))
        }
      }

      const { datasets, total } = await this.datasetService.filterDatasets(filter)
      buildResponse(res, {
        data: datasets,
        message: 'Lay danh sach dataset voi bo loc thanh cong',
        meta: createMetadata({
          totalItems: total,
          itemCount: datasets.length,
          itemsPerPage: limit,
          currentPage: page
        })
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Khong the lay danh sach dataset voi bo loc'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  public getDatasetsByUser = async (req: Request, res: Response) => {
    try {
      const userId = Number.parseInt(req.query.userId as string)
      if (!userId || Number.isNaN(userId)) {
        throw new Error('User ID is required and must be a valid number')
      }

      const datasets = await this.datasetService.getDatasetsByUser(userId)
      buildResponse(res, { data: datasets, message: 'Lay danh sach dataset thanh cong' })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Khong the lay danh sach dataset'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  public getDatasetById = async (req: Request, res: Response) => {
    try {
      const id = Number.parseInt(req.params.id)
      if (!id || Number.isNaN(id)) {
        throw new Error('Dataset ID is required and must be a valid number')
      }

      // Get current user ID from authenticated request
      const currentUser = (req as any).user
      const currentUserId = currentUser?.id ? Number.parseInt(currentUser.id) : undefined

      const dataset = await this.datasetService.getDatasetById(id, currentUserId)
      if (!dataset) {
        throw new Error('Dataset not found')
      }

      buildResponse(res, { data: dataset, message: 'Lay chi tiet dataset thanh cong' })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Khong the lay chi tiet dataset'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  public updateDataset = async (req: Request, res: Response) => {
    try {
      const id = Number.parseInt(req.params.id)
      if (!id || Number.isNaN(id)) {
        throw new Error('Dataset ID is required and must be a valid number')
      }

      const files = (req.files as DatasetUploadFiles) || {}
      const body = req.body as Record<string, any> | undefined
      if (!body) {
        throw new Error('Invalid request data')
      }

      // Build update request with files
      const updateData: IUpdateDataset = {
        name: body.name,
        description: body.description,
        price: body.price ? Number.parseFloat(body.price) : undefined,
        license: body.license,
        terms: body.terms,
        visibility: body.visibility,
        datasetFile: files.datasetFile?.[0],
        testDatasetFile: files.testDatasetFile?.[0],
        thumbnailFile: files.thumbnail?.[0]
      }

      const dataset = await this.datasetService.updateDataset(id, updateData)
      buildResponse(res, { data: dataset, message: 'Cap nhat dataset thanh cong' })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Khong the cap nhat dataset'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  public deleteDataset = async (req: Request, res: Response) => {
    try {
      const id = Number.parseInt(req.params.id)
      if (!id || Number.isNaN(id)) {
        throw new Error('Dataset ID is required and must be a valid number')
      }

      await this.datasetService.deleteDataset(id)
      buildResponse(res, { data: null, message: 'Xoa dataset thanh cong' })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Khong the xoa dataset'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  private parsePositiveInteger(value: any, field: string, defaultValue: number): number {
    if (value === undefined || value === null || value === '') {
      return defaultValue
    }
    const parsed = Number(value)
    if (Number.isNaN(parsed) || parsed <= 0) {
      throw new Error(`${field} must be a positive number`)
    }
    return parsed
  }

  public getDownloadUrl = async (req: Request, res: Response) => {
    try {
      const id = Number.parseInt(req.params.id)
      if (!id || Number.isNaN(id)) {
        throw new Error('Dataset ID is required and must be a valid number')
      }

      const user = (req as any).user
      if (!user || !user.id) {
        throw new Error('User authentication required')
      }

      const downloadUrl = await this.datasetService.generateDownloadUrl(id, user.id)

      buildResponse(res, {
        data: { downloadUrl },
        message: 'Download URL generated successfully'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to generate download URL'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  public getTestDownloadUrl = async (req: Request, res: Response) => {
    try {
      const id = Number.parseInt(req.params.id)
      if (!id || Number.isNaN(id)) {
        throw new Error('Dataset ID is required and must be a valid number')
      }

      const user = (req as any).user
      if (!user || !user.id) {
        throw new Error('User authentication required')
      }

      const downloadUrl = await this.datasetService.generateTestDownloadUrl(id)

      buildResponse(res, {
        data: { downloadUrl },
        message: 'Test dataset download URL generated successfully'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to generate test download URL'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }
}
