import { Request, Response, NextFunction } from 'express'
import { JWTService } from '@/module/auth/services/jwt.service'
import { userRepository } from '@/repository/userRepo/user.repository'
import { buildResponse } from '@/exceptions/api'
import { HTTP_STATUS } from '@/utils/constants/Constant'
import { container } from 'tsyringe'

const jwtService = container.resolve(JWTService)

export const authenticateToken = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const authHeader = req.headers.authorization
    const token = authHeader && authHeader.split(' ')[1] // Bearer TOKEN

    if (!token) {
      buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        message: 'Access token is required'
      })
      return
    }

    const decoded = jwtService.verifyAccessToken(token)
    if (!decoded || !decoded.email) {
      buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        message: 'Invalid or expired token'
      })
      return
    }

    // Find user by email from token
    const user = await userRepository.findOneBy({ email: decoded.email })
    if (!user) {
      buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        message: 'User not found'
      })
      return
    }

    // Attach user to request
    ;(req as any).user = {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      avatar: user.avatar
    }

    next()
  } catch (error) {
    buildResponse(res, {
      success: false,
      statusCode: HTTP_STATUS.UNAUTHORIZED,
      message: 'Authentication failed'
    })
  }
}

/**
 * Optional authentication middleware - doesn't fail if no token is provided
 * but sets req.user if a valid token is present
 */
export const optionalAuthenticateToken = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const authHeader = req.headers.authorization
    const token = authHeader && authHeader.split(' ')[1] // Bearer TOKEN

    if (!token) {
      // No token provided, continue without authentication
      next()
      return
    }

    try {
      const decoded = jwtService.verifyAccessToken(token)
      if (decoded && decoded.email) {
        // Find user by email from token
        const user = await userRepository.findOneBy({ email: decoded.email })
        if (user) {
          // Attach user to request
          ;(req as any).user = {
            id: user.id,
            email: user.email,
            displayName: user.displayName,
            avatar: user.avatar
          }
        }
      }
    } catch (error) {
      // Invalid token, but continue without authentication
      console.warn('Optional auth: Invalid token provided, continuing without authentication')
    }

    next()
  } catch (error) {
    // On any error, continue without authentication
    next()
  }
}

