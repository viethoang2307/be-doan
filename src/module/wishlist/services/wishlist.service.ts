import { DatasetEntity } from '@/models/entity/dataset.entity'
import { UserEntity } from '@/models/entity/user.entity'
import { datasetRepository } from '@/repository/datasetRepo/dataset.repository'
import { userRepository } from '@/repository/userRepo/user.repository'
import { HTTP_STATUS } from '@/utils/constants/Constant'
import { injectable } from 'tsyringe'
import { IsNull } from 'typeorm'

@injectable()
export class WishlistService {
  public async getWishlist(userId: number): Promise<DatasetEntity[]> {
    await this.ensureUserExists(userId)

    const datasets = await datasetRepository
      .createQueryBuilder('dataset')
      .innerJoin('dataset.users', 'wishlistUser', 'wishlistUser.id = :userId', { userId })
      .leftJoinAndSelect('dataset.user', 'creator')
      .leftJoinAndSelect('dataset.org', 'org')
      .leftJoinAndSelect('dataset.dataSource', 'dataSource')
      .leftJoinAndSelect('dataset.tags', 'tags')
      .where('dataset.deletedAt IS NULL')
      .orderBy('dataset.createdAt', 'DESC')
      .getMany()

    return datasets
  }

  public async addToWishlist(userId: number, datasetId: number): Promise<DatasetEntity> {
    const user = await userRepository.findOne({
      where: { id: userId },
      relations: ['wishlist_datasets']
    })
    if (!user) {
      throw this.buildError('User not found')
    }

    const dataset = await datasetRepository.findOne({
      where: { id: datasetId, deletedAt: IsNull() },
      relations: ['user', 'org', 'dataSource', 'tags']
    })
    if (!dataset) {
      throw this.buildError('Dataset not found')
    }

    const currentWishlist = (user.wishlist_datasets ?? []) as DatasetEntity[]
    const alreadyInWishlist = currentWishlist.some((item) => item.id === datasetId)
    if (!alreadyInWishlist) {
      user.wishlist_datasets = [...currentWishlist, dataset]
      await userRepository.save(user)
    }

    return dataset
  }

  public async removeFromWishlist(userId: number, datasetId: number): Promise<void> {
    const user = await userRepository.findOne({
      where: { id: userId },
      relations: ['wishlist_datasets']
    })
    if (!user) {
      throw this.buildError('User not found')
    }

    const currentWishlist = (user.wishlist_datasets ?? []) as DatasetEntity[]
    const hasDataset = currentWishlist.some((dataset) => dataset.id === datasetId)
    if (!hasDataset) {
      throw this.buildError('Dataset not found in wishlist', HTTP_STATUS.NOT_FOUND)
    }

    user.wishlist_datasets = currentWishlist.filter((dataset) => dataset.id !== datasetId)
    await userRepository.save(user)
  }

  private async ensureUserExists(userId: number): Promise<UserEntity> {
    const user = await userRepository.findOne({ where: { id: userId } })
    if (!user) {
      throw this.buildError('User not found')
    }
    return user
  }

  private buildError(message: string, statusCode: number = HTTP_STATUS.BAD_REQUEST): Error & { statusCode: number } {
    const error = new Error(message) as Error & { statusCode: number }
    error.statusCode = statusCode
    return error
  }
}
