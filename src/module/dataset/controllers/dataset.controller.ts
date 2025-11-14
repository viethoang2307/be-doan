import { buildResponse, createMetadata } from '@/exceptions/api'
import { except } from '@/exceptions/index'
import { DatasetService } from '@/module/dataset/services/dataset.service'
import { ICreateDataset, IUpdateDataset } from '@/types/index'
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
      const datasetFile = files.datasetFile?.[0]
      const thumbnailFile = files.thumbnail?.[0]
      const body = req.body as Record<string, any>

      this.ensureRequiredFields(body, ['name', 'slug', 'license', 'terms'])
      const price = this.parseRequiredNumber(body.price, 'price')

      const payload: ICreateDataset = {
        name: body.name,
        slug: body.slug,
        description: body.description ?? undefined,
        price,
        url: body.url,
        format: this.normalizeFormat(body.format),
        thumbnail: body.thumbnail,
        license: body.license,
        terms: body.terms,
        visibility: this.normalizeVisibility(body.visibility),
        created_by: this.parseOptionalNumber(body.created_by, 'created_by'),
        org_id: this.parseOptionalNumber(body.org_id, 'org_id'),
        data_source_id: this.parseOptionalNumber(body.data_source_id, 'data_source_id')
      }

      if (datasetFile) {
        payload.url = datasetFile.path
        payload.format = this.detectFormatFromFile(datasetFile) ?? payload.format
      }
      if (thumbnailFile) {
        payload.thumbnail = thumbnailFile.path
      }

      if (!payload.format && payload.url) {
        payload.format = this.detectFormatFromUrl(payload.url)
      }

      if (!payload.url) {
        throw new Error('Dataset file or url is required')
      }
      if (!payload.thumbnail) {
        throw new Error('Thumbnail file or thumbnail url is required')
      }

      const dataset = await this.datasetService.createDataset(payload)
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
      const data: IUpdateDataset = { ...body }
      if (body?.format !== undefined) {
        data.format = this.normalizeFormat(body.format)
      }

      const dataset = await this.datasetService.updateDataset(id, data)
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

  private parseRequiredNumber(value: any, field: string): number {
    if (value === undefined || value === null || value === '') {
      throw new Error(`${field} is required`)
    }
    const parsed = Number(value)
    if (Number.isNaN(parsed)) {
      throw new Error(`${field} must be a valid number`)
    }
    return parsed
  }

  private parseOptionalNumber(value: any, field: string): number | undefined {
    if (value === undefined || value === null || value === '') {
      return undefined
    }
    const parsed = Number(value)
    if (Number.isNaN(parsed)) {
      throw new Error(`${field} must be a valid number`)
    }
    return parsed
  }

  private ensureRequiredFields(data: Record<string, any>, fields: string[]) {
    fields.forEach((field) => {
      if (data[field] === undefined || data[field] === null || data[field] === '') {
        throw new Error(`${field} is required`)
      }
    })
  }

  private normalizeVisibility(value?: string): 'private' | 'org' | 'public' {
    const allowed = new Set(['private', 'org', 'public'])
    const normalized = value?.toLowerCase()
    if (normalized && allowed.has(normalized)) {
      return normalized as 'private' | 'org' | 'public'
    }
    return 'public'
  }

  private detectFormatFromFile(file?: Express.Multer.File): string | undefined {
    if (!file) {
      return undefined
    }
    const extension = this.extractExtension(file.originalname)
    if (extension) {
      return extension
    }
    const mimePart = file.mimetype?.split('/')?.pop()
    return this.normalizeFormat(mimePart)
  }

  private detectFormatFromUrl(url?: string): string | undefined {
    return this.extractExtension(url)
  }

  private extractExtension(value?: string): string | undefined {
    if (!value) {
      return undefined
    }
    const match = value.toLowerCase().match(/\.([a-z0-9]+)(?:$|\?)/)
    return match?.[1]
  }

  private normalizeFormat(value?: string): string | undefined {
    const normalized = value?.trim().toLowerCase()
    return normalized || undefined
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
