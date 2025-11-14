import { auth } from '@/firebase/firebaseAdmin'
import { UserEntity } from '@/models/entity/user.entity'
import { userRepository } from '@/repository/userRepo/user.repository'
import { ILoginOAuth } from '@/types/index'
import { inject, injectable } from 'tsyringe'
import { JWTService } from './jwt.service'

@injectable()
export class AuthService {
  constructor(
    @inject(JWTService)
    private jwtService: JWTService
  ) {}

  public async loginOAuth(authData: ILoginOAuth) {
    try {
      const decodedToken = await auth.verifyIdToken(authData.idToken)
      const dataUser = await auth.getUser(decodedToken.uid)
      let user = await userRepository.findOneBy({ email: dataUser.email! })
      
      if (!user) {
        const newUser: UserEntity = userRepository.create({
          displayName: dataUser.displayName,
          email: dataUser.email,
          avatar: dataUser.photoURL
        })
        user = await userRepository.save(newUser)
      }

      // Generate JWT tokens
      const accessToken = this.jwtService.generateAccessToken(user)
      const refreshToken = this.jwtService.generateRefreshToken(user)

      return {
        access_token: accessToken,
        refresh_token: refreshToken,
        user: {
          id: user.id,
          email: user.email,
          displayName: user.displayName,
          avatar: user.avatar
        }
      }
    } catch (error) {
      // Log lỗi chi tiết
      console.error('OAuth login error:', error)
      throw new Error('Unauthorized')
    }
  }
}
