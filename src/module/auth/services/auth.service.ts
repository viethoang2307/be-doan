import { auth } from '@/firebase/firebaseAdmin'
import { UserEntity } from '@/models/entity/user.entity'
import { userRepository } from '@/repository/userRepo/user.repository'
import { ILoginOAuth } from '@/types/index'
import { injectable } from 'tsyringe'
@injectable()
export class AuthService {
  public async loginOAuth(authData: ILoginOAuth) {
    try {
      const decodedToken = await auth.verifyIdToken(authData.idToken)
      const dataUser = await auth.getUser(decodedToken.uid)
      const existingUser = await userRepository.findOneBy({ email: dataUser.email! })
      if (existingUser) return existingUser
      const newUser: UserEntity = userRepository.create({
        displayName: dataUser.displayName,
        email: dataUser.email,
        avatar: dataUser.photoURL
      })
      return await userRepository.save(newUser)
    } catch (error) {
      // Log lỗi chi tiết
      console.error('OAuth login error:', error)
      throw new Error('Unauthorized')
    }
  }
}
