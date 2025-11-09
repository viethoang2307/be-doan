import { buildResponse } from '@/exceptions/api'
import { ChallengeModelService } from '@/module/challenges/services/ChallengeModelService'
import { HTTP_STATUS, RESPONSE } from '@/utils/constants/Constant'
import { Request, Response } from 'express'
import { ChallengeModelItem } from '@/models/entity/challengeModel.entity'

type ModelVisibilityFilter = 'all' | 'yours' | 'shared'

const ALLOWED_VISIBILITY: ModelVisibilityFilter[] = ['all', 'yours', 'shared']

const parseVisibility = (value: unknown): 'yours' | 'shared' | undefined => {
  if (typeof value !== 'string') {
    return undefined
  }

  const normalized = value.trim().toLowerCase() as ModelVisibilityFilter
  if (!ALLOWED_VISIBILITY.includes(normalized)) {
    return undefined
  }

  if (normalized === 'all') {
    return undefined
  }

  return normalized
}

export class ChallengeModelController {
  private readonly modelService = new ChallengeModelService()

  public getModels = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params
      const searchQuery = typeof req.query.search === 'string' ? req.query.search : undefined
      const visibilityFilter = parseVisibility(req.query.visibility)

      const meta = await this.modelService.getChallengeModelMeta(id, {
        search: searchQuery,
        visibility: visibilityFilter
      })

      buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: RESPONSE.CHALLENGE.MODEL_FETCHED,
        data: meta
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch challenge models'
      buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message
      })
    }
  }

  public createModel = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params
      const { name, framework, owner, usage, visibility, pinned } = req.body
      const file = req.file

      // Validate required fields
      if (!name) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.BAD_REQUEST,
          message: 'Tên mô hình là bắt buộc'
        })
        return
      }

      // Get user ID from request (should be set by auth middleware)
      const userId = (req as any).user?.id ?? 1 // Default to 1 for testing
      const userName = (req as any).user?.name ?? 'User' // Default user name

      // Store file path if file was uploaded
      let filePath: string | null = null
      let fileName: string | null = null
      if (file) {
        filePath = `/api/v1/challenges/files/download/${id}/${file.filename}`
        fileName = file.originalname
      }

      // Create model data with defaults
      const newModel: ChallengeModelItem = {
        id: '',
        name: name,
        owner: owner || userName,
        framework: framework || 'TensorFlow',
        updatedAt: new Date().toLocaleString('vi-VN'),
        usage: usage || '0 lần sử dụng',
        visibility: visibility || 'yours',
        avatarUrl: null,
        pinned: pinned === 'true' || pinned === true || false,
        filePath: filePath,
        fileName: fileName
      }

      const createdModel = await this.modelService.createModel(id, newModel)

      buildResponse(res, {
        statusCode: HTTP_STATUS.CREATED,
        message: 'Mô hình đã được tạo thành công',
        data: createdModel
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create model'
      buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message
      })
    }
  }
}
