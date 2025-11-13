import { DatasetEntity } from '@/models/entity/dataset.entity'
import { DataSourceEntity } from '@/models/entity/dataSource.entity'
import { OrgEntity } from '@/models/entity/org.entity'
import { UserEntity } from '@/models/entity/user.entity'
import { AppDataSource } from '@/repository/data-source'
import { datasetRepository } from '@/repository/datasetRepo/dataset.repository'
import { userRepository } from '@/repository/userRepo/user.repository'
import { ICreateDataset, IUpdateDataset } from '@/types/index'
import { FILTER } from '@/utils/constants/Constant'
import { injectable } from 'tsyringe'

@injectable()
export class DatasetService {
  public async createDataset(datasetData: ICreateDataset): Promise<DatasetEntity> {
    let user: UserEntity | null = null
    let org: OrgEntity | null = null
    let dataSource: DataSourceEntity | null = null

    
    if (datasetData.created_by) {
      user = await userRepository.findOne({ where: { id: datasetData.created_by } })
      if (!user) {
        throw new Error('User not found')
      }
    }

    
    if (datasetData.org_id) {
      const orgRepository = AppDataSource.getRepository(OrgEntity)
      org = await orgRepository.findOne({ where: { id: datasetData.org_id } })
      if (!org) {
        throw new Error('Organization not found')
      }
    }

    if (datasetData.data_source_id) {
      const dataSourceRepository = AppDataSource.getRepository(DataSourceEntity)
      dataSource = await dataSourceRepository.findOne({ where: { id: datasetData.data_source_id } })
      if (!dataSource) {
        throw new Error('Data source not found')
      }
    }

    const newDataset: DatasetEntity = datasetRepository.create({
      name: datasetData.name,
      slug: datasetData.slug,
      description: datasetData.description || null,
      price: datasetData.price,
      url: datasetData.url,
      format: datasetData.format || null,
      thumbnail: datasetData.thumbnail,
      license: datasetData.license,
      terms: datasetData.terms,
      visibility: datasetData.visibility || 'public',
      avg_rating: 0,
      total_downloads: 0,
      user: user,
      org: org,
      dataSource: dataSource
    })
    return await datasetRepository.save(newDataset)
  }

  public async getDatasetsByUser(userId: number): Promise<DatasetEntity[]> {
    const datasets = await datasetRepository.find({
      where: { user: { id: userId } },
      relations: ['user', 'org', 'dataSource', 'tags'],
      order: { createdAt: 'DESC' }
    })
    return datasets
  }

  public async getActiveDatasets(page = FILTER.FILTER.PAGE, limit = FILTER.FILTER.LIMIT): Promise<{ datasets: DatasetEntity[]; total: number }> {
    const skip = (page - 1) * limit
    const [datasets, total] = await datasetRepository.findAndCount({
      where: { deletedAt: null },
      relations: ['user', 'org', 'dataSource', 'tags'],
      order: { createdAt: 'DESC' },
      take: limit,
      skip,
      withDeleted: false
    })

    return { datasets, total }
  }

  public async getDatasetById(id: number): Promise<DatasetEntity | null> {
    const dataset = await datasetRepository.findOne({
      where: { id },
      relations: ['user', 'org', 'dataSource', 'tags', 'storageObjects', 'tables', 'dataCards', 'reviews']
    })
    return dataset
  }

  public async updateDataset(id: number, updateData: IUpdateDataset): Promise<DatasetEntity> {
    const dataset = await datasetRepository.findOne({ where: { id } })
    if (!dataset) {
      throw new Error('Dataset not found')
    }

    // Update fields
    if (updateData.name !== undefined) dataset.name = updateData.name
    if (updateData.slug !== undefined) dataset.slug = updateData.slug
    if (updateData.description !== undefined) dataset.description = updateData.description
    if (updateData.price !== undefined) dataset.price = updateData.price
    if (updateData.url !== undefined) dataset.url = updateData.url
    if (updateData.format !== undefined) dataset.format = updateData.format || null
    if (updateData.thumbnail !== undefined) dataset.thumbnail = updateData.thumbnail
    if (updateData.license !== undefined) dataset.license = updateData.license
    if (updateData.terms !== undefined) dataset.terms = updateData.terms
    if (updateData.visibility !== undefined) dataset.visibility = updateData.visibility

    // Update org if provided
    if (updateData.org_id !== undefined) {
      if (updateData.org_id) {
        const orgRepository = AppDataSource.getRepository(OrgEntity)
        const org = await orgRepository.findOne({ where: { id: updateData.org_id } })
        if (!org) {
          throw new Error('Organization not found')
        }
        dataset.org = org
      } else {
        dataset.org = null
      }
    }

    // Update dataSource if provided
    if (updateData.data_source_id !== undefined) {
      if (updateData.data_source_id) {
        const dataSourceRepository = AppDataSource.getRepository(DataSourceEntity)
        const dataSource = await dataSourceRepository.findOne({ where: { id: updateData.data_source_id } })
        if (!dataSource) {
          throw new Error('Data source not found')
        }
        dataset.dataSource = dataSource
      } else {
        dataset.dataSource = null
      }
    }

    return await datasetRepository.save(dataset)
  }

  public async deleteDataset(id: number): Promise<boolean> {
    const dataset = await datasetRepository.findOne({ where: { id } })
    if (!dataset) {
      throw new Error('Dataset not found')
    }
    await datasetRepository.softDelete(id)
    return true
  }
}

