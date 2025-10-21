import { UserEntity } from '@/models/entity/user.entity'
import { JWTService } from '@/module/auth/services/jwt.service'
import { UserService } from '@/module/auth/services/user.service'
import { inject, injectable } from 'tsyringe'
@injectable()
export class AuthService {
  constructor(
    @inject(JWTService) private authService: JWTService, // <-- inject AuthService
    @inject(UserService) private userService: UserService // <-- inject UserService
  ) {}

  async login(user: UserEntity) {
    try {
      const checkUser: UserEntity = await this.userService.getUserOrThrow({ email: user.email })
      const accessToken: string = this.authService.generateAccessToken(checkUser)
      const refreshToken: string = this.authService.generateRefreshToken(checkUser)
    } catch (error) {}
  }
}
