import { buildResponse, createMetadata } from '@/exceptions/api'
import { except } from '@/exceptions/index'
import { DatasetService, ICreateDatasetRequest } from '@/module/dataset/services/dataset.service'
import { FILTER } from '@/utils/constants/Constant'
import { Request, Response } from 'express'
import { inject, injectable } from 'tsyringe'

type DatasetUploadFiles = {
  datasetFile?: Express.Multer.File[]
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

      // Build request for service
      const createRequest: ICreateDatasetRequest = {
        name: body.name,
        description: body.description,
        price: body.price,
        license: body.license,
        terms: body.terms,
        visibility: body.visibility,
        user: user,
        datasetFile: files.datasetFile?.[0],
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

      const dataset = await this.datasetService.getDatasetById(id)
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

      const body = req.body as Record<string, any> | undefined
      if (!body) {
        throw new Error('Invalid request data')
      }

      const dataset = await this.datasetService.updateDataset(id, body)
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
}
