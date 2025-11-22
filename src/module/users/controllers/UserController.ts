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

  public followUser = async (req: Request, res: Response): Promise<any> => {
    try {
      const currentUser = (req as any).user
      if (!currentUser || !currentUser.id) {
        return buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.UNAUTHORIZED,
          message: 'Authentication required'
        })
      }

      const userId = Number.parseInt(req.params.userId || req.body.userId)
      if (!userId || Number.isNaN(userId)) {
        return buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.BAD_REQUEST,
          message: 'User ID is required and must be a valid number'
        })
      }

      const result = await this.userService.followUser(currentUser.id, userId)
      return buildResponse(res, result)
    } catch (error: any) {
      return buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message: error?.message || 'Failed to follow user'
      })
    }
  }

  public unfollowUser = async (req: Request, res: Response): Promise<any> => {
    try {
      const currentUser = (req as any).user
      if (!currentUser || !currentUser.id) {
        return buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.UNAUTHORIZED,
          message: 'Authentication required'
        })
      }

      const userId = Number.parseInt(req.params.userId || req.body.userId)
      if (!userId || Number.isNaN(userId)) {
        return buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.BAD_REQUEST,
          message: 'User ID is required and must be a valid number'
        })
      }

      const result = await this.userService.unfollowUser(currentUser.id, userId)
      return buildResponse(res, result)
    } catch (error: any) {
      return buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message: error?.message || 'Failed to unfollow user'
      })
    }
  }

  public getFollowers = async (req: Request, res: Response): Promise<any> => {
    try {
      const currentUser = (req as any).user
      if (!currentUser || !currentUser.id) {
        return buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.UNAUTHORIZED,
          message: 'Authentication required'
        })
      }

      // Use current user's ID by default, or allow query param to get other user's followers
      const userId = req.query.userId ? Number.parseInt(req.query.userId as string) : currentUser.id

      if (Number.isNaN(userId)) {
        return buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.BAD_REQUEST,
          message: 'User ID must be a valid number'
        })
      }

      const result = await this.userService.getFollowers(userId, req.query.page as string, req.query.limit as string)
      return buildResponse(res, result)
    } catch (error: any) {
      return buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message: error?.message || 'Failed to get followers'
      })
    }
  }

  public getCurrentUser = async (req: Request, res: Response): Promise<any> => {
    try {
      const currentUser = (req as any).user
      if (!currentUser || !currentUser.id) {
        return buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.UNAUTHORIZED,
          message: 'Authentication required'
        })
      }

      const result = await this.userService.getUserById(currentUser.id)
      return buildResponse(res, result)
    } catch (error: any) {
      return buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message: error?.message || 'Failed to get current user'
      })
    }
  }
}

export default new UserController()
