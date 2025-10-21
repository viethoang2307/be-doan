import { User } from '@/models/entity/user.entity'
import { getUserRepository } from '@/repository/repository'

export class UserService {
  public async getAllUsers(): Promise<User[]> {
    const repository = getUserRepository()
    return repository.find()
  }
}
