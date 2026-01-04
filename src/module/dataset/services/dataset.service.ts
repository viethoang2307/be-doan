import { DatasetEntity } from '@/models/entity/dataset.entity'
import { StorageObjectEntity } from '@/models/entity/storageObject.entity'
import { TagEntity } from '@/models/entity/tag.entity'
import { UserEntity } from '@/models/entity/user.entity'
import { UserService } from '@/module/auth/services/user.service'
import { OrderService } from '@/module/order/services/order.service'
import { AppDataSource } from '@/repository/data-source'
import { datasetRepository } from '@/repository/datasetRepo/dataset.repository'
import { datasetDownloadHistoryRepository } from '@/repository/datasetRepo/datasetDownloadHistory'
import { followerRepository } from '@/repository/followerRepo/follower.repository'
import { tagRepository } from '@/repository/tagRepo/tag.repository'
import { userRepository } from '@/repository/userRepo/user.repository'
import { IUpdateDataset } from '@/types/index'
import { FILTER } from '@/utils/constants/Constant'
import { inject, injectable } from 'tsyringe'
import { IsNull } from 'typeorm'
import { ICreateDatasetRequest, IDatasetFilter } from '../interfaces/dataset.interface'
import { GCSSignedUrlService } from './gcs-signed-url.service'
export { ICreateDatasetRequest } from '../interfaces/dataset.interface'

@injectable()
export class DatasetService {
  constructor(
    @inject(GCSSignedUrlService)
    private readonly gcsSignedUrlService: GCSSignedUrlService,
    @inject(UserService) private userService: UserService,
    @inject(OrderService) private orderService: OrderService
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
      visibility: request.visibility || 'public',
      avg_rating: 0,
      total_downloads: 0,
      user: userData,
      content: request.content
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

    // Create test dataset file storage object (optional)
    if (request.testDatasetFile) {
      const testDatasetFileUrl = (request.testDatasetFile as any).gcsUri || (request.testDatasetFile as any).path
      if (!testDatasetFileUrl) {
        throw new Error('Test dataset file upload failed - no URL returned')
      }

      const testDatasetFileStorageObject = storageRepository.create({
        dataset: savedDataset,
        fieldName: request.testDatasetFile.fieldname,
        uri: testDatasetFileUrl,
        originalName: request.testDatasetFile.originalname,
        mimeType: request.testDatasetFile.mimetype,
        format: this.detectFormatFromUri(testDatasetFileUrl),
        filename: (request.testDatasetFile as any).filename || request.testDatasetFile.originalname,
        size: request.testDatasetFile.size,
        fileType: 'test_dataset'
      })
      storageObjectsToCreate.push(testDatasetFileStorageObject)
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

    // Step 6: Process tags - check if exists, create if not, then link to dataset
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

    // Generate and log signed URL for testing
    const datasetToReturn = finalDataset || savedDataset
    const datasetFile = datasetToReturn.storageObjects?.find((obj) => obj.fileType === 'dataset')

    if (datasetFile && datasetFile.uri) {
      try {
        const filename = datasetFile.originalName || datasetFile.filename || 'dataset-file'
        const signedUrl = await this.gcsSignedUrlService.generateSignedDownloadUrl(datasetFile.uri, filename, 1440)
        console.log('\n✅ SIGNED URL:', signedUrl, '\n')
      } catch (error) {
        console.error('Failed to generate signed URL:', error)
      }
    }

    return datasetToReturn
  }

  /**
   * Validate create dataset request
   */
  private validateCreateDatasetRequest(request: ICreateDatasetRequest): void {
    const requiredFields = ['name', 'content']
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
      .orderBy('datasets.createdAt', 'DESC')
      .getMany()

    return Promise.all(
      datasets.map(async (dataset) => {
        dataset.total_downloads = await datasetDownloadHistoryRepository.count({
          where: { dataset: { id: dataset.id } }
        })
        return dataset
      })
    )
  }

  public async getActiveDatasets(
    page = FILTER.FILTER.PAGE,
    limit = FILTER.FILTER.LIMIT
  ): Promise<{ datasets: DatasetEntity[]; total: number }> {
    const skip = (page - 1) * limit

    const [datasets, total] = await datasetRepository.findAndCount({
      where: { deletedAt: IsNull(), visibility: 'public' },
      relations: ['user', 'tags', 'storageObjects'],
      order: { createdAt: 'DESC' },
      take: limit,
      skip
    })

    // Add review count and average rating for each dataset
    const datasetsWithCounts = await Promise.all(
      datasets.map(async (dataset) => {
        const reviewStats = await datasetRepository
          .createQueryBuilder('dataset')
          .select('COUNT(reviews.id)', 'reviewCount')
          .addSelect('COALESCE(AVG(reviews.rating), 0)', 'avgRating')
          .leftJoin('reviews', 'reviews', 'reviews.dataset_id = dataset.id')
          .where('dataset.id = :id', { id: dataset.id })
          .getRawOne()

        // Add computed properties
        ;(dataset as any).reviewCount = parseInt(reviewStats.reviewCount) || 0
        ;(dataset as any).avg_rating = parseFloat(reviewStats.avgRating) || 0
        dataset.total_downloads = await datasetDownloadHistoryRepository.count({
          where: { dataset: { id: dataset.id } }
        })

        return dataset
      })
    )

    return { datasets: datasetsWithCounts, total }
  }

  public async getDatasetById(id: number, currentUserId?: number): Promise<DatasetEntity | null> {
    const dataset = await datasetRepository
      .createQueryBuilder('datasets')
      .leftJoinAndSelect('datasets.storageObjects', 'storageObjects')
      .leftJoinAndSelect('datasets.tags', 'tags')
      .leftJoinAndSelect('datasets.user', 'user')
      .where('datasets.id = :id', { id })
      .getOne()

    if (!dataset || !dataset.user) {
      return dataset
    }

    // Get followers count for the user
    const followersCount = await followerRepository.count({
      where: { user_id: dataset.user.id }
    })

    // Get datasets count for the user (excluding deleted)
    const datasetsCount = await datasetRepository.count({
      where: {
        user: { id: dataset.user.id },
        deletedAt: IsNull()
      }
    })

    // Check if current user is following this user
    let isFollowing = false
    if (currentUserId && currentUserId !== dataset.user.id) {
      const followRelation = await followerRepository.findOne({
        where: {
          user_id: dataset.user.id,
          follower_id: currentUserId
        }
      })
      isFollowing = !!followRelation
    }

    // Add counts and follow status to user object
    ;(dataset.user as any).followersCount = followersCount
    ;(dataset.user as any).datasetsCount = datasetsCount
    ;(dataset.user as any).isFollowing = isFollowing
    dataset.total_downloads = await datasetDownloadHistoryRepository.count({
      where: { dataset: { id: dataset.id } }
    })

    return dataset
  }

  public async updateDataset(id: number, updateData: IUpdateDataset): Promise<DatasetEntity> {
    const dataset = await datasetRepository.findOne({
      where: { id },
      relations: ['storageObjects']
    })
    if (!dataset) {
      throw new Error('Dataset not found')
    }

    if (updateData.name !== undefined) dataset.name = updateData.name
    if (updateData.description !== undefined) dataset.description = updateData.description
    if (updateData.price !== undefined) dataset.price = updateData.price
    if (updateData.content !== undefined) dataset.content = updateData.content
    if (updateData.visibility !== undefined) dataset.visibility = updateData.visibility

    const savedDataset = await datasetRepository.save(dataset)

    const storageRepository = AppDataSource.getRepository(StorageObjectEntity)

    if (updateData.datasetFile) {
      const oldDatasetFile = dataset.storageObjects?.find((obj) => obj.fileType === 'dataset')
      if (oldDatasetFile) {
        await storageRepository.remove(oldDatasetFile)
      }

      const datasetFileUrl = (updateData.datasetFile as any).gcsUri || (updateData.datasetFile as any).path
      if (!datasetFileUrl) {
        throw new Error('Dataset file upload failed - no URL returned')
      }

      const newDatasetFile = storageRepository.create({
        dataset: savedDataset,
        fieldName: updateData.datasetFile.fieldname,
        uri: datasetFileUrl,
        originalName: updateData.datasetFile.originalname,
        mimeType: updateData.datasetFile.mimetype,
        format: this.detectFormatFromUri(datasetFileUrl),
        filename: (updateData.datasetFile as any).filename || updateData.datasetFile.originalname,
        size: updateData.datasetFile.size,
        fileType: 'dataset'
      })
      await storageRepository.save(newDatasetFile)
    }

    if (updateData.testDatasetFile) {
      const oldTestFile = dataset.storageObjects?.find((obj) => obj.fileType === 'test_dataset')
      if (oldTestFile) {
        await storageRepository.remove(oldTestFile)
      }

      const testFileUrl = (updateData.testDatasetFile as any).gcsUri || (updateData.testDatasetFile as any).path
      if (!testFileUrl) {
        throw new Error('Test dataset file upload failed - no URL returned')
      }

      const newTestFile = storageRepository.create({
        dataset: savedDataset,
        fieldName: updateData.testDatasetFile.fieldname,
        uri: testFileUrl,
        originalName: updateData.testDatasetFile.originalname,
        mimeType: updateData.testDatasetFile.mimetype,
        format: this.detectFormatFromUri(testFileUrl),
        filename: (updateData.testDatasetFile as any).filename || updateData.testDatasetFile.originalname,
        size: updateData.testDatasetFile.size,
        fileType: 'test_dataset'
      })
      await storageRepository.save(newTestFile)
    }

    if (updateData.thumbnailFile) {
      const oldThumbnail = dataset.storageObjects?.find((obj) => obj.fileType === 'thumbnail')
      if (oldThumbnail) {
        await storageRepository.remove(oldThumbnail)
      }

      const thumbnailUrl = (updateData.thumbnailFile as any).gcsUri || (updateData.thumbnailFile as any).path
      if (!thumbnailUrl) {
        throw new Error('Thumbnail upload failed - no URL returned')
      }

      const newThumbnail = storageRepository.create({
        dataset: savedDataset,
        fieldName: updateData.thumbnailFile.fieldname,
        uri: thumbnailUrl,
        originalName: updateData.thumbnailFile.originalname,
        mimeType: updateData.thumbnailFile.mimetype,
        format: this.detectFormatFromUri(thumbnailUrl),
        filename: (updateData.thumbnailFile as any).filename || updateData.thumbnailFile.originalname,
        size: updateData.thumbnailFile.size,
        fileType: 'thumbnail'
      })
      await storageRepository.save(newThumbnail)
    }

    return savedDataset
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

    const queryBuilder = datasetRepository
      .createQueryBuilder('dataset')
      .leftJoinAndSelect('dataset.user', 'user')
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
          `(SELECT COALESCE(SUM(COALESCE(so3.size, 0)), 0) / 1048576.0 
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
    const datasets = await queryBuilder
      .addSelect(`(SELECT COUNT(*) FROM reviews r WHERE r.dataset_id = dataset.id)`, 'dataset_reviewCount')
      .addSelect(
        `(SELECT COALESCE(AVG(r2.rating), 0) FROM reviews r2 WHERE r2.dataset_id = dataset.id)`,
        'dataset_avgRating'
      )
      .orderBy('dataset.createdAt', 'DESC')
      .skip(skip)
      .take(limit)
      .getMany()

    // Map the calculated values to the entities
    const datasetsWithCounts = await Promise.all(
      datasets.map(async (dataset) => {
        const reviewStats = await datasetRepository
          .createQueryBuilder('dataset')
          .select('COUNT(reviews.id)', 'reviewCount')
          .addSelect('COALESCE(AVG(reviews.rating), 0)', 'avgRating')
          .leftJoin('reviews', 'reviews', 'reviews.dataset_id = dataset.id')
          .where('dataset.id = :id', { id: dataset.id })
          .getRawOne()

        // Add computed properties
        ;(dataset as any).reviewCount = parseInt(reviewStats.reviewCount) || 0
        ;(dataset as any).avg_rating = parseFloat(reviewStats.avgRating) || 0

        dataset.total_downloads = await datasetDownloadHistoryRepository.count({
          where: { dataset: { id: dataset.id } }
        })
        return dataset
      })
    )

    return { datasets: datasetsWithCounts, total }
  }

  /**
   * Check if user has purchased a dataset
   * @param userId - The user ID
   * @param datasetId - The dataset ID
   * @returns true if user has a PAID order for this dataset
   */
  private async checkUserPurchase(dataset: DatasetEntity, user: UserEntity): Promise<boolean> {
    const paidOrder = await this.orderService.getOrder(dataset, user)
    if (paidOrder?.status === 'PAID') {
      return true
    }
    return false
  }
  private getFileStorageObject(dataset: DatasetEntity, fileType: string): StorageObjectEntity | undefined {
    return dataset.storageObjects?.find((obj) => obj.fileType === fileType)
  }
  /**
   * Generate download URL for a dataset file
   * This should be called after verifying user has purchased/owns the dataset
   * @param datasetId - The dataset ID
   * @param userId - The user requesting download (for ownership verification)
   * @returns Signed URL for downloading the file (valid for 24 hours)
   */
  public async generateDownloadUrl(datasetId: number, userId: number): Promise<string> {
    const dataset = await datasetRepository
      .createQueryBuilder('dataset')
      .leftJoinAndSelect('dataset.storageObjects', 'storageObjects')
      .leftJoinAndSelect('dataset.user', 'user')
      .where('dataset.id = :datasetId', { datasetId })
      .getOne()
    const user = await this.userService.getUserOrThrow({ id: userId })
    if (!dataset) {
      throw new Error('Dataset not found')
    }
    const isFree = dataset.price === 0
    const isOwner = dataset.user?.id === user.id

    if (!isFree && !isOwner) {
      const hasPurchased = await this.checkUserPurchase(dataset, user)
      if (!hasPurchased) {
        throw new Error('You must purchase this dataset before downloading')
      }
    }
    const datasetFile = this.getFileStorageObject(dataset, 'dataset')

    if (!datasetFile || !datasetFile.uri) {
      throw new Error('Dataset file not found')
    }

    const filename = datasetFile.originalName || datasetFile.filename || 'dataset-file'
    await datasetDownloadHistoryRepository.save({
      user: user,
      dataset: dataset
    })
    // Generate signed URL with 24 hour expiration
    const signedUrl = await this.gcsSignedUrlService.generateSignedDownloadUrl(datasetFile.uri, filename, 1440)

    return signedUrl
  }

  /**
   * Generate download URL for a test dataset file
   * Test dataset files are free to download without purchase verification
   * @param datasetId - The dataset ID
   * @returns Signed URL for downloading the test file (valid for 24 hours)
   */
  public async generateTestDownloadUrl(datasetId: number, userId: number): Promise<string> {
    const dataset = await datasetRepository
      .createQueryBuilder('dataset')
      .leftJoinAndSelect('dataset.storageObjects', 'storageObjects')
      .leftJoinAndSelect('dataset.user', 'user')
      .where('dataset.id = :datasetId', { datasetId })
      .getOne()
    const user = await this.userService.getUserOrThrow({ id: userId })
    if (!dataset) {
      throw new Error('Dataset not found')
    }

    const testDatasetFile = this.getFileStorageObject(dataset, 'test_dataset')

    if (!testDatasetFile || !testDatasetFile.uri) {
      throw new Error('Test dataset file not found')
    }

    const filename = testDatasetFile.originalName || testDatasetFile.filename || 'test-dataset-file'

    // await datasetDownloadHistoryRepository.save({
    //   user: user,
    //   dataset: dataset
    // })

    const signedUrl = await this.gcsSignedUrlService.generateSignedDownloadUrl(testDatasetFile.uri, filename, 1440)

    return signedUrl
  }
}
