import { buildResponse } from '@/exceptions/api'
import { except } from '@/exceptions/index'
import { DatasetService } from '@/module/dataset/services/dataset.service'
import { ICreateDataset, IUpdateDataset } from '@/types/index'
import { Request, Response } from 'express'
import { inject, injectable } from 'tsyringe'

@injectable()
export class DatasetController {
  constructor(
    @inject(DatasetService)
    private readonly datasetService: DatasetService
  ) {}

  public createDataset = async (req: Request, res: Response) => {
    try {
      const data: ICreateDataset = req.body
      if (!data) throw new Error('Invalid request data')
      
      const dataset = await this.datasetService.createDataset(data)
      buildResponse(res, { data: dataset, message: 'Tao dataset thanh cong' })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Khong the tao dataset'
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

      const data: IUpdateDataset = req.body
      if (!data) {
        throw new Error('Invalid request data')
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
}

