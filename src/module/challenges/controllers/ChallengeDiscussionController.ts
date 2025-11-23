import { buildResponse } from '@/exceptions/api'
import { ChallengeDiscussionService } from '@/module/challenges/services/ChallengeDiscussionService'
import { HTTP_STATUS, RESPONSE } from '@/utils/constants/Constant'
import { Request, Response } from 'express'

const DISCUSSION_VIEW_FILTERS = ['all', 'owned', 'bookmarks'] as const
type DiscussionViewFilter = (typeof DISCUSSION_VIEW_FILTERS)[number]

const parseViewFilter = (value: unknown): 'owned' | 'bookmarks' | undefined => {
  if (typeof value !== 'string') {
    return undefined
  }

  const normalized = value.trim().toLowerCase() as DiscussionViewFilter
  if (!DISCUSSION_VIEW_FILTERS.includes(normalized)) {
    return undefined
  }

  if (normalized === 'owned' || normalized === 'bookmarks') {
    return normalized
  }

  return undefined
}

export class ChallengeDiscussionController {
  private readonly discussionService = new ChallengeDiscussionService()

  public getDiscussionTopics = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params
      const search =
        typeof req.query.search === 'string' && req.query.search.trim().length ? req.query.search : undefined
      const view = parseViewFilter(req.query.view)
      const user = (req as any).user
      const userId = user?.id ? Number(user.id) : undefined

      const result = await this.discussionService.getDiscussionTopics(id, {
        search,
        view,
        currentUserId: userId
      })

      if (!result) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.NOT_FOUND,
          message: RESPONSE.CHALLENGE.DISCUSSION_NOT_FOUND
        })
        return
      }

      buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: RESPONSE.CHALLENGE.DISCUSSION_FETCHED,
        data: result
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch challenge discussions'
      buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message
      })
    }
  }

  public getDiscussionTopic = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id, discussionId } = req.params
      const user = (req as any).user
      const userId = user?.id ? Number(user.id) : undefined
      const topic = await this.discussionService.getDiscussionTopicById(id, discussionId, userId)

      if (!topic) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.NOT_FOUND,
          message: RESPONSE.CHALLENGE.DISCUSSION_NOT_FOUND
        })
        return
      }

      buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: RESPONSE.CHALLENGE.DISCUSSION_FETCHED,
        data: topic
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch discussion topic'
      buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message
      })
    }
  }

  public createDiscussionTopic = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id: challengeId } = req.params
      const { title, content } = req.body

      if (!title || !title.trim()) {
        buildResponse(res, {
          statusCode: HTTP_STATUS.BAD_REQUEST,
          message: 'Tiêu đề thảo luận là bắt buộc',
          data: null
        })
        return
      }

      if (!content || !content.trim()) {
        buildResponse(res, {
          statusCode: HTTP_STATUS.BAD_REQUEST,
          message: 'Nội dung thảo luận là bắt buộc',
          data: null
        })
        return
      }

      // Get user info from request (should be set by auth middleware)
      const user = (req as any).user
      const authorName = user?.displayName || user?.name || user?.username || 'Anonymous User'
      const authorAvatar = user?.avatar || user?.avatarUrl || undefined
      const userId = user?.id ? Number(user.id) : undefined

      const topic = await this.discussionService.createDiscussionTopic(
        challengeId,
        title,
        content,
        authorName,
        authorAvatar,
        userId
      )

      buildResponse(res, {
        statusCode: HTTP_STATUS.CREATED,
        message: 'Tạo chủ đề thảo luận thành công',
        data: topic
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create discussion topic'
      buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message
      })
    }
  }

  public upvoteDiscussionTopic = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id: challengeId, discussionId: topicId } = req.params
      const user = (req as any).user
      const userId = user?.id ? Number(user.id) : undefined

      if (!userId) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.UNAUTHORIZED,
          message: 'Bạn cần đăng nhập để upvote'
        })
        return
      }

      const topic = await this.discussionService.upvoteDiscussionTopic(challengeId, topicId, userId)

      if (!topic) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.NOT_FOUND,
          message: RESPONSE.CHALLENGE.DISCUSSION_NOT_FOUND
        })
        return
      }

      buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: 'Upvoted successfully',
        data: topic
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to upvote discussion topic'
      const statusCode = message.includes('đã upvote') || message.includes('cần đăng nhập') 
        ? HTTP_STATUS.BAD_REQUEST 
        : HTTP_STATUS.INTERNAL_SERVER_ERROR
      buildResponse(res, {
        success: false,
        statusCode,
        message
      })
    }
  }

  public addCommentToTopic = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id: challengeId, discussionId: topicId } = req.params
      const { content, parentCommentId } = req.body

      if (!content || !content.trim()) {
        buildResponse(res, {
          statusCode: HTTP_STATUS.BAD_REQUEST,
          message: 'Nội dung bình luận là bắt buộc',
          data: null
        })
        return
      }

      // Get user info from request (should be set by auth middleware)
      const user = (req as any).user
      const authorName = user?.name || user?.displayName || user?.username || 'Anonymous User'
      const authorAvatar = user?.avatar || user?.avatarUrl || undefined

      const parentId = parentCommentId ? parseInt(parentCommentId, 10) : undefined
      if (parentCommentId && isNaN(parentId!)) {
        buildResponse(res, {
          statusCode: HTTP_STATUS.BAD_REQUEST,
          message: 'parentCommentId phải là một số hợp lệ',
          data: null
        })
        return
      }

      const userId = user?.id ? Number(user.id) : undefined
      
      const topic = await this.discussionService.addCommentToTopic(
        challengeId,
        topicId,
        content,
        authorName,
        authorAvatar,
        parentId,
        userId
      )

      if (!topic) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.NOT_FOUND,
          message: RESPONSE.CHALLENGE.DISCUSSION_NOT_FOUND
        })
        return
      }

      buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: 'Bình luận đã được thêm thành công',
        data: topic
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to add comment'
      buildResponse(res, {
        success: false,
        statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message
      })
    }
  }

  public upvoteComment = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id: challengeId, discussionId: topicId, commentId } = req.params
      const commentIdNum = parseInt(commentId, 10)
      const user = (req as any).user
      const userId = user?.id ? Number(user.id) : undefined

      if (isNaN(commentIdNum)) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.BAD_REQUEST,
          message: 'Comment ID phải là một số hợp lệ'
        })
        return
      }

      if (!userId) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.UNAUTHORIZED,
          message: 'Bạn cần đăng nhập để upvote'
        })
        return
      }

      const comment = await this.discussionService.upvoteComment(challengeId, topicId, commentIdNum, userId)

      if (!comment) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.NOT_FOUND,
          message: 'Không tìm thấy bình luận'
        })
        return
      }

      // Return updated topic with all comments
      const topic = await this.discussionService.getDiscussionTopicById(challengeId, topicId)
      
      buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: 'Đã upvote bình luận thành công',
        data: topic
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to upvote comment'
      const statusCode = message.includes('đã upvote') || message.includes('cần đăng nhập') 
        ? HTTP_STATUS.BAD_REQUEST 
        : HTTP_STATUS.INTERNAL_SERVER_ERROR
      buildResponse(res, {
        success: false,
        statusCode,
        message
      })
    }
  }

  public deleteDiscussionTopic = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id: challengeId, discussionId: topicId } = req.params
      const user = (req as any).user
      const userId = user?.id ? Number(user.id) : undefined

      if (!userId) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.UNAUTHORIZED,
          message: 'Bạn cần đăng nhập để thực hiện thao tác này'
        })
        return
      }

      const deleted = await this.discussionService.deleteDiscussionTopic(challengeId, topicId, userId)

      if (!deleted) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.NOT_FOUND,
          message: 'Không tìm thấy chủ đề thảo luận'
        })
        return
      }

      buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: 'Đã xóa chủ đề thảo luận thành công',
        data: null
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete discussion topic'
      const statusCode = message.includes('quyền') ? HTTP_STATUS.FORBIDDEN : HTTP_STATUS.INTERNAL_SERVER_ERROR
      buildResponse(res, {
        success: false,
        statusCode,
        message
      })
    }
  }

  public deleteComment = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id: challengeId, discussionId: topicId, commentId } = req.params
      const user = (req as any).user
      const userId = user?.id ? Number(user.id) : undefined

      if (!userId) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.UNAUTHORIZED,
          message: 'Bạn cần đăng nhập để thực hiện thao tác này'
        })
        return
      }

      const commentIdNum = parseInt(commentId, 10)
      if (isNaN(commentIdNum)) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.BAD_REQUEST,
          message: 'Comment ID phải là một số hợp lệ'
        })
        return
      }

      const deleted = await this.discussionService.deleteComment(challengeId, topicId, commentIdNum, userId)

      if (!deleted) {
        buildResponse(res, {
          success: false,
          statusCode: HTTP_STATUS.NOT_FOUND,
          message: 'Không tìm thấy bình luận'
        })
        return
      }

      buildResponse(res, {
        statusCode: HTTP_STATUS.OK,
        message: 'Đã xóa bình luận thành công',
        data: null
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete comment'
      const statusCode = message.includes('quyền') ? HTTP_STATUS.FORBIDDEN : HTTP_STATUS.INTERNAL_SERVER_ERROR
      buildResponse(res, {
        success: false,
        statusCode,
        message
      })
    }
  }
}
