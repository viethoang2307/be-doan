import { DatasetEntity } from '@/models/entity/dataset.entity'
import { StorageObjectEntity } from '@/models/entity/storageObject.entity'
import { TagEntity } from '@/models/entity/tag.entity'
import { AppDataSource } from '@/repository/data-source'
import { datasetRepository } from '@/repository/datasetRepo/dataset.repository'
import { tagRepository } from '@/repository/tagRepo/tag.repository'
import { userRepository } from '@/repository/userRepo/user.repository'
import { IUpdateDataset } from '@/types/index'
import { FILTER } from '@/utils/constants/Constant'
import { inject, injectable } from 'tsyringe'
import { IsNull } from 'typeorm'
import { ICreateDatasetRequest, IDatasetFilter } from '../interfaces/dataset.interface'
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
    if (request.datasetFile) {
      const originalName = request.datasetFile.originalname.toLowerCase()
      const datasetFileUri = (request.datasetFile as any).gcsUri || (request.datasetFile as any).path

      // Check if file is CSV
      if (originalName.endsWith('.csv')) {
        try {
          // If file is uploaded to GCS, use the GCS URI directly
          // The parseCSVSchema method supports both local paths and HTTP(S) URLs
          if ((request.datasetFile as any).gcsUri) {
            // For GCS files, we need to use the public URL or signed URL
            // The datasetFileUri should be a valid HTTP(S) URL
            const gcsUri = (request.datasetFile as any).gcsUri

            // Check if it's a gs:// URI and convert to HTTPS URL if needed
            if (gcsUri.startsWith('gs://')) {
              // Extract bucket and path from gs://bucket/path
              const match = gcsUri.match(/^gs:\/\/([^\/]+)\/(.+)$/)
              if (match) {
                const bucket = match[1]
                const filePath = match[2]
                const httpsUrl = `https://storage.googleapis.com/${bucket}/${filePath}`
                await this.datasetSchemaService.processDatasetCSV(savedDataset, httpsUrl, datasetFileUri)
              } else {
                console.error('Invalid GCS URI format:', gcsUri)
              }
            } else if (gcsUri.startsWith('http://') || gcsUri.startsWith('https://')) {
              // Already a valid HTTP(S) URL
              await this.datasetSchemaService.processDatasetCSV(savedDataset, gcsUri, datasetFileUri)
            }
          } else {
            // For local files (Cloudinary or local storage)
            const localFilePath = (request.datasetFile as any).path
            await this.datasetSchemaService.processDatasetCSV(savedDataset, localFilePath, datasetFileUri)
          }
        } catch (error) {
          console.error('Failed to process CSV schema:', error)
        }
      }
    }

    // Step 7: Process tags - check if exists, create if not, then link to dataset
    if (request.tags && request.tags.length > 0) {
      const tagEntities: TagEntity[] = []

      for (const tagName of request.tags) {
        if (!tagName || tagName.trim() === '') {
          continue // Skip empty tag names
        }

        // Check if tag already exists
        let tag = await tagRepository.findOne({
          where: { name: tagName.trim() }
        })

        // If tag doesn't exist, create a new one
        if (!tag) {
          tag = tagRepository.create({
            name: tagName.trim()
          })
          tag = await tagRepository.save(tag)
        }

        tagEntities.push(tag)
      }

      // Link tags to dataset (TypeORM will handle the junction table dataset_tags)
      if (tagEntities.length > 0) {
        savedDataset.tags = tagEntities
        await datasetRepository.save(savedDataset)
      }
    }

    // Reload dataset with all relations to return complete data
    const finalDataset = await datasetRepository.findOne({
      where: { id: savedDataset.id },
      relations: ['user', 'tags', 'storageObjects']
    })

    return finalDataset || savedDataset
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

    const storageRepository = AppDataSource.getRepository(StorageObjectEntity)
    await storageRepository.delete({ dataset: { id } })

    await datasetRepository.softDelete(id)
    return true
  }

  public async filterDatasets(filter: IDatasetFilter): Promise<{ datasets: DatasetEntity[]; total: number }> {
    const page = filter.page || FILTER.FILTER.PAGE
    const limit = filter.limit || FILTER.FILTER.LIMIT
    const skip = (page - 1) * limit

    // Build base query
    const queryBuilder = datasetRepository
      .createQueryBuilder('dataset')
      .leftJoinAndSelect('dataset.user', 'user')
      .leftJoinAndSelect('dataset.org', 'org')
      .leftJoinAndSelect('dataset.dataSource', 'dataSource')
      .leftJoinAndSelect('dataset.tags', 'tags')
      .leftJoinAndSelect('dataset.storageObjects', 'storageObjects')
      .where('dataset.deletedAt IS NULL')
      .andWhere('dataset.visibility = :visibility', { visibility: 'public' })

    if (filter.format && filter.format.length > 0) {
      queryBuilder.andWhere(
        `EXISTS (
          SELECT 1 FROM storage_objects so_format 
          WHERE so_format.dataset_id = dataset.id 
          AND so_format."mimeType" IN (:...mimeTypes)
          AND so_format."mimeType" NOT LIKE :imagePrefix
        )`,
        {
          mimeTypes: filter.format,
          imagePrefix: 'image/%'
        }
      )
    }

    if (filter.time && filter.time !== 'all') {
      const now = new Date()
      let startDate: Date

      switch (filter.time) {
        case 'today':
          startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate())
          break
        case 'this_week':
          const dayOfWeek = now.getDay()
          startDate = new Date(now)
          startDate.setDate(now.getDate() - dayOfWeek)
          startDate.setHours(0, 0, 0, 0)
          break
        case 'this_month':
          startDate = new Date(now.getFullYear(), now.getMonth(), 1)
          break
        case 'this_year':
          startDate = new Date(now.getFullYear(), 0, 1)
          break
        default:
          startDate = new Date(0)
      }

      queryBuilder.andWhere('dataset.createdAt >= :startDate', { startDate })
    }

    if (filter.minPrice !== undefined && filter.minPrice !== null) {
      queryBuilder.andWhere('dataset.price >= :minPrice', { minPrice: filter.minPrice })
    }
    if (filter.maxPrice !== undefined && filter.maxPrice !== null) {
      queryBuilder.andWhere('dataset.price <= :maxPrice', { maxPrice: filter.maxPrice })
    }

    if (filter.minRating !== undefined && filter.minRating !== null) {
      queryBuilder.andWhere(
        `(SELECT COALESCE(AVG(review.rating), 0) 
          FROM reviews review 
          WHERE review.dataset_id = dataset.id) >= :minRating`,
        { minRating: filter.minRating }
      )
    }

    if (filter.type) {
      if (filter.type === 'free') {
        queryBuilder.andWhere('dataset.price = 0')
      } else if (filter.type === 'paid') {
        queryBuilder.andWhere('dataset.price > 0')
      }
    }

    if (filter.minSize !== undefined || filter.maxSize !== undefined) {
      if (filter.minSize !== undefined) {
        queryBuilder.andWhere(
          `(SELECT COALESCE(SUM(COALESCE(so2.size, 0)), 0) / 1048576.0 
            FROM storage_objects so2 
            WHERE so2.dataset_id = dataset.id 
            AND so2."mimeType" NOT LIKE 'image/%') >= :minSizeMB`,
          { minSizeMB: filter.minSize }
        )
      }

      if (filter.maxSize !== undefined) {
        queryBuilder.andWhere(
          `(SELECT COALESCE(SUM(COALESCE(so3.size, so3."byteSize", 0)), 0) / 1048576.0 
            FROM storage_objects so3 
            WHERE so3.dataset_id = dataset.id 
            AND so3."mimeType" NOT LIKE 'image/%') <= :maxSizeMB`,
          { maxSizeMB: filter.maxSize }
        )
      }
    }

    // Filter by tag IDs
    if (filter.tagIds && filter.tagIds.length > 0) {
      queryBuilder.andWhere(
        `EXISTS (
          SELECT 1 FROM dataset_tags dt 
          WHERE dt."datasetsId" = dataset.id 
          AND dt."tagsId" IN (:...tagIds)
        )`,
        { tagIds: filter.tagIds }
      )
    }

    // Get total count before pagination
    const total = await queryBuilder.getCount()

    // Apply pagination and ordering
    const datasets = await queryBuilder.orderBy('dataset.createdAt', 'DESC').skip(skip).take(limit).getMany()

    return { datasets, total }
  }
}
