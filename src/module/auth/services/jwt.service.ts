import { config } from '@/config'
import { UserEntity } from '@/models/entity/user.entity'
import jwt, { JwtPayload } from 'jsonwebtoken'
import { injectable } from 'tsyringe'

@injectable()
export class JWTService {
  generateAccessToken(user: UserEntity): string {
    return jwt.sign({ email: user.email }, config.ACCESS_TOKEN_SECRET, {
      expiresIn: '7d'
    })
  }

  generateRefreshToken(user: UserEntity): string {
    return jwt.sign({ email: user.email }, config.REFRESH_TOKEN_SECRET, {
      expiresIn: '30d'
    })
  }

  verifyAccessToken(token: string): JwtPayload | null {
    try {
      const decoded = jwt.verify(token, config.ACCESS_TOKEN_SECRET) as JwtPayload
      return decoded
    } catch (error) {
      return null
    }
  }

  verifyRefreshToken(token: string): any {
    try {
      const decoded = jwt.verify(token, config.REFRESH_TOKEN_SECRET) as JwtPayload
      return decoded
    } catch (error) {
      return null
    }
  }
}
