import { createMetadata } from '@/exceptions/api'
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
}

export default new UserService()
