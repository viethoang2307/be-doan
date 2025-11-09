import { buildResponse } from '@/exceptions/api'
import { UserService } from '@/module/users/services/UserService'
import { HTTP_STATUS, RESPONSE } from '@/utils/constants/Constant'
import { Request, Response } from 'express'

export class UserController {
  private readonly userService = new UserService()

  public listUsers = async (_req: Request, res: Response): Promise<void> => {
    try {
      const users = await this.userService.getAllUsers()
      buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: RESPONSE.USER.PROFILE_FETCHED,
        data: users
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch users'
      buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message
      })
    }
  }
}
