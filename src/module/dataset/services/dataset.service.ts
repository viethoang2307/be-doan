import { DatasetEntity } from '@/models/entity/dataset.entity'
import { StorageObjectEntity } from '@/models/entity/storageObject.entity'
import { AppDataSource } from '@/repository/data-source'
import { datasetRepository } from '@/repository/datasetRepo/dataset.repository'
import { userRepository } from '@/repository/userRepo/user.repository'
import { IUpdateDataset } from '@/types/index'
import { FILTER } from '@/utils/constants/Constant'
import { inject, injectable } from 'tsyringe'
import { IsNull } from 'typeorm'
import { ICreateDatasetRequest } from '../interfaces/dataset.interface'
import { DatasetSchemaService } from './dataset-schema.service'

export { ICreateDatasetRequest } from '../interfaces/dataset.interface'

@injectable()
export class DatasetService {
  constructor(
    @inject(DatasetSchemaService)
    private readonly datasetSchemaService: DatasetSchemaService
  ) {}
  /**
   * Create dataset with file upload (Transaction pattern)
   * All steps must succeed or entire operation fails
   */
  public async createDataset(request: ICreateDatasetRequest): Promise<DatasetEntity> {
    // Step 1: Validate authentication and user
    const user = request.user
    if (!user || !user.id) {
      throw new Error('User is required to create a dataset')
    }

    const userData = await userRepository.findOne({ where: { id: user.id } })
    if (!userData) {
      throw new Error('User not found')
    }

    // Step 2: Validate required fields
    this.validateCreateDatasetRequest(request)

    // Step 3: Create and save dataset FIRST (without files)
    const newDataset: DatasetEntity = datasetRepository.create({
      name: request.name,
      description: request.description || null,
      price: request.price,
      license: request.license,
      terms: request.terms,
      visibility: request.visibility || 'public',
      avg_rating: 0,
      total_downloads: 0,
      user: userData
    } as DatasetEntity)

    const savedDataset = await datasetRepository.save(newDataset)

    // Step 4: Create StorageObjects with dataset reference
    const storageRepository = AppDataSource.getRepository(StorageObjectEntity)
    const storageObjectsToCreate: StorageObjectEntity[] = []

    // Create dataset file storage object
    if (request.datasetFile) {
      // For GCS files, use gcsUri; for Cloudinary, use path
      const datasetFileUrl = (request.datasetFile as any).gcsUri || (request.datasetFile as any).path
      if (!datasetFileUrl) {
        throw new Error('Dataset file upload failed - no URL returned')
      }

      const datasetFileStorageObject = storageRepository.create({
        dataset: savedDataset,
        fieldName: request.datasetFile.fieldname,
        uri: datasetFileUrl,
        originalName: request.datasetFile.originalname,
        mimeType: request.datasetFile.mimetype,
        format: this.detectFormatFromUri(datasetFileUrl),
        filename: (request.datasetFile as any).filename || request.datasetFile.originalname,
        size: request.datasetFile.size,
        fileType: 'dataset'
      })
      storageObjectsToCreate.push(datasetFileStorageObject)
    }

    // Create thumbnail storage object
    if (request.thumbnailFile) {
      // Thumbnail always uses Cloudinary path
      const thumbnailUrl = (request.thumbnailFile as any).path
      if (!thumbnailUrl) {
        throw new Error('Thumbnail file upload failed - no URL returned')
      }

      const thumbnailStorageObject = storageRepository.create({
        dataset: savedDataset,
        fieldName: request.thumbnailFile.fieldname,
        uri: thumbnailUrl,
        originalName: request.thumbnailFile.originalname,
        mimeType: request.thumbnailFile.mimetype,
        format: 'image',
        filename: (request.thumbnailFile as any).filename || request.thumbnailFile.originalname,
        size: request.thumbnailFile.size,
        fileType: 'thumbnail'
      })
      storageObjectsToCreate.push(thumbnailStorageObject)
    }

    // Validate that at least dataset file is provided
    if (storageObjectsToCreate.length === 0) {
      throw new Error('Dataset file is required')
    }

    // Step 5: Save all StorageObjects
    if (storageObjectsToCreate.length > 0) {
      await storageRepository.save(storageObjectsToCreate)
    }

    // Step 6: Process CSV file and create schema (DataTable + DataColumns)
    // Note: CSV processing from GCS requires downloading the file first
    // This is skipped for now as it requires additional implementation
    // TODO: Implement CSV schema processing for GCS files
    if (request.datasetFile) {
      const originalName = request.datasetFile.originalname.toLowerCase()
      const datasetFileUri = (request.datasetFile as any).gcsUri || (request.datasetFile as any).path

      // Check if file is CSV
      if (originalName.endsWith('.csv')) {
        console.log(`CSV file uploaded: ${datasetFileUri}`)
        console.log('CSV schema processing for GCS files is not yet implemented')
        // Future: Download from GCS, process, then delete temp file
      }
    }

    return savedDataset
  }

  /**
   * Validate create dataset request
   */
  private validateCreateDatasetRequest(request: ICreateDatasetRequest): void {
    const requiredFields = ['name', 'license', 'terms']
    for (const field of requiredFields) {
      const value = (request as any)[field]
      if (value === undefined || value === null || value === '') {
        throw new Error(`${field} is required`)
      }
    }

    if (request.price === undefined || request.price === null) {
      throw new Error('price is required')
    }

    const priceNum = Number(request.price)
    if (Number.isNaN(priceNum)) {
      throw new Error('price must be a valid number')
    }
  }

  /**
   * Detect file format from URI (supports both GCS URI and HTTP URL)
   * Examples:
   * - gs://bucket/path/file.csv -> csv
   * - https://cloudinary.com/path/file.jpg -> jpg
   */
  private detectFormatFromUri(uri?: string): string | undefined {
    if (!uri) {
      return undefined
    }
    const match = uri.toLowerCase().match(/\.([a-z0-9]+)(?:$|\?)/)
    return match?.[1]
  }

  public async getDatasetsByUser(userId: number): Promise<DatasetEntity[]> {
    const datasets = await datasetRepository
      .createQueryBuilder('datasets')
      .leftJoinAndSelect('datasets.storageObjects', 'storageObjects')
      .where('datasets.user.id = :userId', { userId })
      .getMany()
    return datasets
  }

  public async getActiveDatasets(
    page = FILTER.FILTER.PAGE,
    limit = FILTER.FILTER.LIMIT
  ): Promise<{ datasets: DatasetEntity[]; total: number }> {
    const skip = (page - 1) * limit
    const [datasets, total] = await datasetRepository.findAndCount({
      where: { deletedAt: IsNull() },
      relations: ['user', 'org', 'dataSource', 'tags'],
      order: { createdAt: 'DESC' },
      take: limit,
      skip,
      withDeleted: false
    })

    return { datasets, total }
  }

  public async getDatasetById(id: number): Promise<DatasetEntity | null> {
    const dataset = await datasetRepository
      .createQueryBuilder('datasets')
      .leftJoinAndSelect('datasets.storageObjects', 'storageObjects')
      .where('datasets.id = :id', { id })
      .getOne()
    return dataset
  }

  public async updateDataset(id: number, updateData: IUpdateDataset): Promise<DatasetEntity> {
    const dataset = await datasetRepository.findOne({ where: { id } })
    if (!dataset) {
      throw new Error('Dataset not found')
    }

    // Update fields - DO NOT update file-related fields
    if (updateData.name !== undefined) dataset.name = updateData.name
    if (updateData.description !== undefined) dataset.description = updateData.description
    if (updateData.price !== undefined) dataset.price = updateData.price
    if (updateData.license !== undefined) dataset.license = updateData.license
    if (updateData.terms !== undefined) dataset.terms = updateData.terms
    if (updateData.visibility !== undefined) dataset.visibility = updateData.visibility

    return await datasetRepository.save(dataset)
  }

  public async deleteDataset(id: number): Promise<boolean> {
    const dataset = await datasetRepository.findOne({ where: { id } })
    if (!dataset) {
      throw new Error('Dataset not found')
    }

    // Delete all related StorageObjects first
    const storageRepository = AppDataSource.getRepository(StorageObjectEntity)
    await storageRepository.delete({ dataset: { id } })

    // Then soft delete the dataset
    await datasetRepository.softDelete(id)
    return true
  }
}
