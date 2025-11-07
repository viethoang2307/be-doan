import { UserEntity } from '@/models/entity/user.entity'
import { getUserRepository } from '@/repository/userRepo/user.repository'

export class UserService {
  public async getAllUsers(): Promise<UserEntity[]> {
    const repository = getUserRepository()
    return repository.find()
  }
}
