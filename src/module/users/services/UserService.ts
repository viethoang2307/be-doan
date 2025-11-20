import { createMetadata } from '@/exceptions/api'
import { followerRepository } from '@/repository/followerRepo/follower.repository'
import { userRepository } from '@/repository/userRepo/user.repository'
import { FILTER, HTTP_STATUS, RESPONSE } from '@/utils/constants/Constant'

export class UserService {
  public async listUsers(pageParam?: number | string, limitParam?: number | string) {
    const page = parseInt(String(pageParam || FILTER.FILTER.PAGE), 10)
    const limit = parseInt(String(limitParam || FILTER.FILTER.LIMIT), 10)
    const take = limit > 0 ? limit : FILTER.FILTER.LIMIT
    const skip = page > 0 ? (page - 1) * take : 0

    const [items, total] = await userRepository.findAndCount({
      skip,
      take,
      order: { id: 'DESC' }
    })

    const sanitized = items.map((u: any) => {
      const { passwordHash, ...rest } = u
      return rest
    })

    const meta = createMetadata({
      totalItems: total,
      itemCount: sanitized.length,
      itemsPerPage: take,
      currentPage: page
    })

    return {
      success: true,
      statusCode: HTTP_STATUS.OK,
      message: RESPONSE.COMMON.ACTION_SUCCESS,
      data: sanitized,
      meta
    }
  }

  public async createUser(payload: any) {
    const { email, displayName, passwordHash, avatar } = payload

    if (email) {
      const exist = await userRepository.findOneBy({ email })
      if (exist) {
        return {
          success: false,
          statusCode: HTTP_STATUS.CONFLICT,
          message: RESPONSE.AUTH.EMAIL_EXISTS
        }
      }
    }

    const user = userRepository.create({ email, displayName, passwordHash, avatar })
    const saved = await userRepository.save(user)
    const { passwordHash: _, ...sanitized } = saved as any

    return {
      success: true,
      statusCode: HTTP_STATUS.CREATED,
      message: RESPONSE.USER.CREATE_SUCCESS,
      data: sanitized
    }
  }

  public async updateUser(idParam: number | string, payload: any) {
    const id = Number(idParam)
    const exist = await userRepository.findOneBy({ id })
    if (!exist) {
      return {
        success: false,
        statusCode: HTTP_STATUS.NOT_FOUND,
        message: RESPONSE.USER.NOT_FOUND
      }
    }

    // Prevent updating id
    if (payload && payload.id) delete payload.id

    const merged = Object.assign(exist, payload)
    const saved = await userRepository.save(merged)
    const { passwordHash, ...sanitized } = saved as any

    return {
      success: true,
      statusCode: HTTP_STATUS.OK,
      message: RESPONSE.USER.UPDATE_SUCCESS,
      data: sanitized
    }
  }

  public async deleteUser(idParam: number | string) {
    const id = Number(idParam)
    const exist = await userRepository.findOneBy({ id })
    if (!exist) {
      return {
        success: false,
        statusCode: HTTP_STATUS.NOT_FOUND,
        message: RESPONSE.USER.NOT_FOUND
      }
    }

    await userRepository.delete(id)

    return {
      success: true,
      statusCode: HTTP_STATUS.OK,
      message: RESPONSE.USER.DELETE_SUCCESS
    }
  }

  public async followUser(followerId: number, userId: number) {
    // Check if user exists
    const user = await userRepository.findOneBy({ id: userId })
    if (!user) {
      return {
        success: false,
        statusCode: HTTP_STATUS.NOT_FOUND,
        message: RESPONSE.USER.NOT_FOUND
      }
    }

    // Check if trying to follow themselves
    if (followerId === userId) {
      return {
        success: false,
        statusCode: HTTP_STATUS.BAD_REQUEST,
        message: 'Không thể follow chính mình'
      }
    }

    // Check if already following
    const existingFollow = await followerRepository.findOne({
      where: {
        user_id: userId,
        follower_id: followerId
      }
    })

    if (existingFollow) {
      return {
        success: false,
        statusCode: HTTP_STATUS.CONFLICT,
        message: 'Bạn đã follow người dùng này rồi'
      }
    }

    // Create follow relationship
    const follow = followerRepository.create({
      user_id: userId,
      follower_id: followerId
    })

    await followerRepository.save(follow)

    return {
      success: true,
      statusCode: HTTP_STATUS.CREATED,
      message: 'Follow người dùng thành công',
      data: null
    }
  }

  public async unfollowUser(followerId: number, userId: number) {
    // Check if user exists
    const user = await userRepository.findOneBy({ id: userId })
    if (!user) {
      return {
        success: false,
        statusCode: HTTP_STATUS.NOT_FOUND,
        message: RESPONSE.USER.NOT_FOUND
      }
    }

    // Check if follow relationship exists
    const existingFollow = await followerRepository.findOne({
      where: {
        user_id: userId,
        follower_id: followerId
      }
    })

    if (!existingFollow) {
      return {
        success: false,
        statusCode: HTTP_STATUS.NOT_FOUND,
        message: 'Bạn chưa follow người dùng này'
      }
    }

    // Delete follow relationship
    await followerRepository.delete({
      user_id: userId,
      follower_id: followerId
    })

    return {
      success: true,
      statusCode: HTTP_STATUS.OK,
      message: 'Unfollow người dùng thành công',
      data: null
    }
  }

  public async getFollowers(userId: number, pageParam?: number | string, limitParam?: number | string) {
    // Check if user exists
    const user = await userRepository.findOneBy({ id: userId })
    if (!user) {
      return {
        success: false,
        statusCode: HTTP_STATUS.NOT_FOUND,
        message: RESPONSE.USER.NOT_FOUND
      }
    }

    const page = parseInt(String(pageParam || FILTER.FILTER.PAGE), 10)
    const limit = parseInt(String(limitParam || FILTER.FILTER.LIMIT), 10)
    const take = limit > 0 ? limit : FILTER.FILTER.LIMIT
    const skip = page > 0 ? (page - 1) * take : 0

    // Get followers with user details
    const [followers, total] = await followerRepository.findAndCount({
      where: {
        user_id: userId
      },
      relations: ['follower'],
      skip,
      take,
      order: { follower_id: 'DESC' }
    })

    // Sanitize user data (remove passwordHash)
    const sanitized = followers
      .map((f) => {
        const follower = f.follower as any
        if (follower) {
          const { passwordHash, ...rest } = follower
          return {
            id: follower.id,
            email: follower.email,
            displayName: follower.displayName,
            avatar: follower.avatar,
            createdAt: follower.createdAt,
            updatedAt: follower.updatedAt
          }
        }
        return null
      })
      .filter(Boolean)

    const meta = createMetadata({
      totalItems: total,
      itemCount: sanitized.length,
      itemsPerPage: take,
      currentPage: page
    })

    return {
      success: true,
      statusCode: HTTP_STATUS.OK,
      message: 'Lấy danh sách followers thành công',
      data: sanitized,
      meta
    }
  }

  public async getUserById(id: number) {
    const user = await userRepository.findOneBy({ id })
    if (!user) {
      return {
        success: false,
        statusCode: HTTP_STATUS.NOT_FOUND,
        message: RESPONSE.USER.NOT_FOUND
      }
    }

    // Remove sensitive data
    const { passwordHash, ...sanitized } = user as any

    return {
      success: true,
      statusCode: HTTP_STATUS.OK,
      message: RESPONSE.COMMON.ACTION_SUCCESS,
      data: sanitized
    }
  }
}

export default new UserService()
