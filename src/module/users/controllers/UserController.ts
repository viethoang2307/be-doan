import { buildResponse } from '@/exceptions/api'
import userService from '@/module/users/services/UserService'
import { HTTP_STATUS } from '@/utils/constants/Constant'
import { Request, Response } from 'express'

export class UserController {
  private readonly userService = userService

  public listUsers = async (req: Request, res: Response): Promise<any> => {
    try {
      const result = await this.userService.listUsers(req.query.page as any, req.query.limit as any)
      return buildResponse(res, result)
    } catch (error: any) {
      return buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message: error?.message || 'Failed to fetch users'
      })
    }
  }

  public createUser = async (req: Request, res: Response): Promise<any> => {
    try {
      const result = await this.userService.createUser(req.body)
      return buildResponse(res, result)
    } catch (error: any) {
      return buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message: error?.message || 'Failed to create user'
      })
    }
  }

  public updateUser = async (req: Request, res: Response): Promise<any> => {
    try {
      const result = await this.userService.updateUser(req.params.id, req.body)
      return buildResponse(res, result)
    } catch (error: any) {
      return buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message: error?.message || 'Failed to update user'
      })
    }
  }

  public deleteUser = async (req: Request, res: Response): Promise<any> => {
    try {
      const result = await this.userService.deleteUser(req.params.id)
      return buildResponse(res, result)
    } catch (error: any) {
      return buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message: error?.message || 'Failed to delete user'
      })
    }
  }
}

export default new UserController()
