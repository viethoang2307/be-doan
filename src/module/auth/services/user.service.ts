import { UserEntity } from '@/models/entity/user.entity'
import { userRepository } from '@/repository/userRepo/user.repository'
import { RESPONSE } from '@/utils/constants/Constant'
import { injectable } from 'tsyringe'
@injectable()
export class UserService {
  async getUser(options: Partial<UserEntity>): Promise<UserEntity | null> {
    return userRepository.createQueryBuilder('user').where(options).getOne()
  }

  async getUserOrThrow(options: Partial<UserEntity>): Promise<UserEntity> {
    const user = await this.getUser(options)
    if (!user) {
      throw new Error(RESPONSE.USER.NOT_FOUND)
    }
    return user
  }
}
