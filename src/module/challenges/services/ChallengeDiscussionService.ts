import { ChallengeDiscussionTopic, ChallengeDiscussionCommentData } from '@/models/entity/challengeDiscussion.entity'
import { ChallengeDiscussionComment } from '@/models/entity/challengeDiscussionComment.entity'
import { getChallengeDiscussionRepository, getChallengeDiscussionCommentRepository, getChallengeRepository } from '@/repository/challengeRepo/challenge.repository'
import { QueryFailedError } from 'typeorm'

export interface ChallengeDiscussionListResult {
  pinned: ChallengeDiscussionTopic[]
  topics: ChallengeDiscussionTopic[]
}

type DiscussionViewFilter = 'owned' | 'bookmarks'

interface DiscussionTopicFilters {
  search?: string
  view?: DiscussionViewFilter
  currentUserName?: string
  currentUserId?: number
}

const FALLBACK_DISCUSSION_TOPICS = [
  {
    id: 'ml-sprint-intro-thread',
    challengeId: 'private-ml-sprint',
    title: 'Sprint kickoff: share your first impressions and blockers',
    author: {
      name: 'Trang Bui',
      avatarUrl: 'https://i.pravatar.cc/120?img=31',
      roleBadge: 'Host'
    },
    commentCount: 9,
    votes: 21,
    owned: true,
    body: 'Chào cả đội! Đây là luồng thảo luận để mọi người cập nhật tiến độ, các khó khăn gặp phải và đề xuất hỗ trợ.\n\nChecklist gợi ý\n\n1. Đã truy cập được dataset nội bộ chưa?\n2. Pipeline hiện tại đang dừng ở bước nào?\n3. Cần mentor hỗ trợ về compute hay modeling?',
    createdAt: new Date('2025-04-20T09:00:00Z'),
    updatedAt: new Date('2025-04-23T03:00:00Z')
  },
  {
    id: 'official-discord',
    challengeId: 'private-ml-sprint',
    title: 'This Competition has an Official Discord Channel',
    author: {
      name: "Myles O'Neill",
      avatarUrl: 'https://i.pravatar.cc/120?img=47',
      roleBadge: 'Kaggle Staff'
    },
    commentCount: 178,
    votes: 146,
    bookmarked: true,
    body: 'In addition to this competition forum, you can continue the discussion in our official Kaggle Discord Server here: discord.gg/kaggle.\n\nThe Discord is a great place to ask getting started questions, chat about the nuances of this competition, and connect with potential teammates.',
    createdAt: new Date('2023-01-01T00:00:00Z'),
    updatedAt: new Date('2023-03-01T00:00:00Z')
  },
  {
    id: 'ensemble-vs-single',
    challengeId: 'private-ml-sprint',
    title: 'Bạn đang dùng ensemble hay single model cho vòng submission cuối?',
    author: {
      name: 'Khoa Tran',
      avatarUrl: 'https://i.pravatar.cc/120?img=29'
    },
    commentCount: 3,
    votes: 7,
    body: 'Team mình cân nhắc giữa việc đẩy một mô hình TabNet tối ưu hay thử stacking với gradient boosting. Mọi người đang theo chiến lược nào?',
    createdAt: new Date('2025-04-23T01:00:00Z'),
    updatedAt: new Date('2025-04-23T02:00:00Z')
  },
  {
    id: 'score-012031',
    challengeId: 'private-ml-sprint',
    title: 'Notebook with Score: 0.12031, ideas to improve?',
    author: {
      name: 'Rohit Kauri',
      avatarUrl: 'https://i.pravatar.cc/120?img=58'
    },
    commentCount: 6,
    votes: 0,
    bookmarked: true,
    body: 'Sharing a baseline notebook that reached 0.12031 with heavy feature engineering. Open to ideas on blending more models or improving outlier handling.',
    createdAt: new Date('2025-04-02T09:30:00Z'),
    updatedAt: new Date('2025-04-05T12:10:00Z')
  }
] as any as ChallengeDiscussionTopic[]

export class ChallengeDiscussionService {
  public async getDiscussionTopics(
    challengeId: string,
    filters: DiscussionTopicFilters = {}
  ): Promise<ChallengeDiscussionListResult | null> {
    const repository = getChallengeDiscussionRepository()
    try {
      const topics = await repository.find({
        where: { challengeId },
        relations: ['authorUser'],
        order: { votes: 'DESC', updatedAt: 'DESC' }
      })

      if (!topics.length) {
        return this.getFallbackTopics(challengeId, filters)
      }

      // Map authorUser to author interface for each topic
      topics.forEach(topic => {
        if (topic.authorUser) {
          topic.author = {
            id: topic.authorUser.id,
            name: topic.authorUser.displayName || 'Unknown',
            avatarUrl: topic.authorUser.avatar || undefined
          }
        } else if (topic.createdBy) {
          // Fallback if user not found
          topic.author = {
            id: topic.createdBy,
            name: 'Unknown',
            avatarUrl: undefined
          }
        } else {
          // No author set
          topic.author = {
            name: 'Unknown',
            avatarUrl: undefined
          }
        }
      })

      // Set owned property based on current user ID
      if (filters.currentUserId !== undefined) {
        topics.forEach(topic => {
          topic.owned = topic.createdBy === filters.currentUserId
        })
      }

      const filtered = this.applyFilters(topics, filters)
      return this.partitionTopics(filtered)
    } catch (error) {
      if (this.shouldFallback(error)) {
        return this.getFallbackTopics(challengeId, filters)
      }
      throw error
    }
  }

  public async getDiscussionTopicById(challengeId: string, topicId: string, currentUserId?: number): Promise<ChallengeDiscussionTopic | null> {
    const repository = getChallengeDiscussionRepository()
    const commentRepository = getChallengeDiscussionCommentRepository()
    try {
      const topic = await repository.findOne({ 
        where: { challengeId, id: topicId },
        relations: ['authorUser']
      })
      if (topic) {
        // Map authorUser to author interface
        if (topic.authorUser) {
          topic.author = {
            id: topic.authorUser.id,
            name: topic.authorUser.displayName || 'Unknown',
            avatarUrl: topic.authorUser.avatar || undefined
          }
        } else if (topic.createdBy) {
          topic.author = {
            id: topic.createdBy,
            name: 'Unknown',
            avatarUrl: undefined
          }
        } else {
          topic.author = {
            name: 'Unknown',
            avatarUrl: undefined
          }
        }

        // Set owned property based on current user ID
        if (currentUserId !== undefined) {
          topic.owned = topic.createdBy === currentUserId
        }

        // Load comments from the separate table
        const comments = await commentRepository.find({
          where: { topicId },
          order: { createdAt: 'ASC' }
        })
        
        // Convert to interface format and build reply structure
        const commentsMap = new Map<number, ChallengeDiscussionCommentData>()
        const rootComments: ChallengeDiscussionCommentData[] = []
        
        // First pass: create all comment objects
        for (const comment of comments) {
          // Ensure author.id is set from createdBy if available
          const authorId = comment.createdBy !== null && comment.createdBy !== undefined 
            ? comment.createdBy 
            : (comment.author?.id !== undefined && comment.author?.id !== null ? comment.author.id : undefined)
          
          const commentInterface: ChallengeDiscussionCommentData & { createdAt?: Date } = {
            id: comment.id.toString(),
            author: {
              ...comment.author,
              id: authorId
            },
            postedAgo: this.formatPostedAgo(comment.createdAt),
            content: comment.content,
            likes: comment.likes,
            upvotedBy: Array.isArray(comment.upvotedBy) ? comment.upvotedBy : [],
            replies: [],
            createdAt: comment.createdAt
          }
          commentsMap.set(comment.id, commentInterface)
        }
        
        // Second pass: build parent-child relationships
        for (const comment of comments) {
          const commentInterface = commentsMap.get(comment.id)!
          if (comment.parentCommentId) {
            const parent = commentsMap.get(comment.parentCommentId)
            if (parent) {
              if (!parent.replies) {
                parent.replies = []
              }
              parent.replies.push(commentInterface)
            }
          } else {
            rootComments.push(commentInterface)
          }
        }
        
        // Update comment count and assign comments as runtime property
        topic.commentCount = comments.length
        topic.comments = rootComments
        
        return topic
      }
      return this.getFallbackTopic(challengeId, topicId)
    } catch (error) {
      if (this.shouldFallback(error)) {
        return this.getFallbackTopic(challengeId, topicId)
      }
      throw error
    }
  }

  private formatPostedAgo(date: Date): string {
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMins < 1) return 'Posted just now'
    if (diffMins < 60) return `Posted ${diffMins} minute${diffMins > 1 ? 's' : ''} ago`
    if (diffHours < 24) return `Posted ${diffHours} hour${diffHours > 1 ? 's' : ''} ago`
    return `Posted ${diffDays} day${diffDays > 1 ? 's' : ''} ago`
  }

  private getFallbackTopics(
    challengeId: string,
    filters: DiscussionTopicFilters
  ): ChallengeDiscussionListResult {
    const topics = FALLBACK_DISCUSSION_TOPICS.filter((topic) => topic.challengeId === challengeId)
    const filtered = this.applyFilters(topics, filters)
    return this.partitionTopics(filtered)
  }

  private getFallbackTopic(challengeId: string, topicId: string): ChallengeDiscussionTopic | null {
    return FALLBACK_DISCUSSION_TOPICS.find((topic) => topic.challengeId === challengeId && topic.id === topicId) ?? null
  }

  private partitionTopics(topics: ChallengeDiscussionTopic[]): ChallengeDiscussionListResult {
    return {
      pinned: [],
      topics: topics
    }
  }

  private applyFilters(
    topics: ChallengeDiscussionTopic[],
    filters: DiscussionTopicFilters
  ): ChallengeDiscussionTopic[] {
    const normalizedSearch = filters.search?.trim().toLowerCase() ?? ''
    const view = filters.view

    return topics.filter((topic) => this.matchesView(topic, view) && this.matchesSearch(topic, normalizedSearch))
  }

  private matchesView(topic: ChallengeDiscussionTopic, view?: DiscussionViewFilter): boolean {
    if (!view) {
      return true
    }

    if (view === 'owned') {
      if (topic.owned) {
        return true
      }

      const badge = topic.author?.roleBadge?.toLowerCase() ?? ''
      return badge.includes('host') || badge.includes('organizer') || badge.includes('team')
    }

    if (view === 'bookmarks') {
      return Boolean(topic.bookmarked)
    }

    return true
  }

  private matchesSearch(topic: ChallengeDiscussionTopic, search: string): boolean {
    if (!search) {
      return true
    }

    const haystacks = [
      topic.title,
      topic.author?.name,
      topic.body || ''
    ]

    return haystacks.some((value) => (value ?? '').toLowerCase().includes(search))
  }

  private shouldFallback(error: unknown): boolean {
    if (error instanceof QueryFailedError) {
      const driverError = error.driverError as { code?: string; message?: string } | undefined
      if (driverError?.code === '42P01') {
        return true
      }
      const message = driverError?.message ?? error.message
      if (message && /relation .* does not exist/i.test(message)) {
        return true
      }
    }
    return false
  }

  public async createDiscussionTopic(
    challengeId: string,
    title: string,
    content: string,
    authorName: string,
    authorAvatar?: string,
    userId?: number
  ): Promise<ChallengeDiscussionTopic> {
    const repository = getChallengeDiscussionRepository()
    
    // Generate unique topic ID
    const timestamp = Date.now()
    const topicId = `topic-${challengeId}-${timestamp}`
    
    const topic = repository.create({
      id: topicId,
      challengeId,
      title,
      createdBy: userId || null,
      commentCount: 0,
      votes: 0,
      body: content
    })
    
    await repository.save(topic)
    return topic
  }

  public async upvoteDiscussionTopic(challengeId: string, topicId: string, userId?: number): Promise<ChallengeDiscussionTopic | null> {
    const repository = getChallengeDiscussionRepository()
    
    try {
      const topic = await repository.findOne({ where: { challengeId, id: topicId } })
      
      if (!topic) {
        return null
      }

      if (!userId) {
        throw new Error('Bạn cần đăng nhập để upvote')
      }

      // Initialize upvotedBy if it doesn't exist
      const upvotedBy: number[] = Array.isArray(topic.upvotedBy) ? topic.upvotedBy : []
      
      // Check if user has already upvoted
      if (upvotedBy.includes(userId)) {
        throw new Error('Bạn đã upvote chủ đề này rồi')
      }
      
      // Add user ID to upvotedBy array and increment votes
      upvotedBy.push(userId)
      topic.upvotedBy = upvotedBy
      topic.votes = (topic.votes || 0) + 1
      await repository.save(topic)
      
      return topic
    } catch (error) {
      if (this.shouldFallback(error)) {
        // For fallback data, just return the topic with incremented votes
        const fallbackTopic = this.getFallbackTopic(challengeId, topicId)
        if (fallbackTopic) {
          fallbackTopic.votes = (fallbackTopic.votes || 0) + 1
          return fallbackTopic
        }
        return null
      }
      throw error
    }
  }

  public async addCommentToTopic(
    challengeId: string,
    topicId: string,
    content: string,
    authorName: string,
    authorAvatar?: string,
    parentCommentId?: number,
    userId?: number
  ): Promise<ChallengeDiscussionTopic | null> {
    const repository = getChallengeDiscussionRepository()
    const commentRepository = getChallengeDiscussionCommentRepository()
    
    try {
      const topic = await repository.findOne({ where: { challengeId, id: topicId } })
      
      if (!topic) {
        return null
      }
      
      // Create new comment in the database
      const newComment = commentRepository.create({
        topicId,
        challengeId,
        parentCommentId: parentCommentId || null,
        author: {
          id: userId || undefined,
          name: authorName,
          avatarUrl: authorAvatar
        },
        createdBy: userId || null,
        content: content.trim(),
        likes: 0
      })
      
      await commentRepository.save(newComment)
      
      // Recalculate comment count from database
      const commentCount = await commentRepository.count({ where: { topicId } })
      topic.commentCount = commentCount
      await repository.save(topic)
      
      // Return updated topic with comments loaded (pass userId to ensure author.id is set)
      return this.getDiscussionTopicById(challengeId, topicId, userId)
    } catch (error) {
      if (this.shouldFallback(error)) {
        // For fallback data, add comment to the fallback topic
        const fallbackTopic = this.getFallbackTopic(challengeId, topicId)
        if (fallbackTopic) {
          const commentId = `comment-${topicId}-${Date.now()}`
          const newComment: ChallengeDiscussionCommentData = {
            id: commentId,
            author: {
              name: authorName,
              avatarUrl: authorAvatar
            },
            postedAgo: 'Posted just now',
            content: content.trim(),
            likes: 0
          }
          fallbackTopic.commentCount = (fallbackTopic.commentCount || 0) + 1
          return fallbackTopic
        }
        return null
      }
      throw error
    }
  }

  public async upvoteComment(challengeId: string, topicId: string, commentId: number, userId?: number): Promise<ChallengeDiscussionComment | null> {
    const commentRepository = getChallengeDiscussionCommentRepository()
    
    try {
      const comment = await commentRepository.findOne({ 
        where: { 
          id: commentId,
          topicId,
          challengeId
        } 
      })
      
      if (!comment) {
        return null
      }

      if (!userId) {
        throw new Error('Bạn cần đăng nhập để upvote')
      }

      // Initialize upvotedBy if it doesn't exist
      const upvotedBy: number[] = Array.isArray(comment.upvotedBy) ? comment.upvotedBy : []
      
      // Check if user has already upvoted
      if (upvotedBy.includes(userId)) {
        throw new Error('Bạn đã upvote bình luận này rồi')
      }
      
      // Add user ID to upvotedBy array and increment likes
      upvotedBy.push(userId)
      comment.upvotedBy = upvotedBy
      comment.likes = (comment.likes || 0) + 1
      await commentRepository.save(comment)
      
      return comment
    } catch (error) {
      if (this.shouldFallback(error)) {
        return null
      }
      throw error
    }
  }

  public async deleteDiscussionTopic(challengeId: string, topicId: string, userId?: number): Promise<boolean> {
    const repository = getChallengeDiscussionRepository()
    const challengeRepository = getChallengeRepository()
    try {
      const topic = await repository.findOne({ where: { challengeId, id: topicId } })
      
      if (!topic) {
        return false
      }

      if (userId === undefined) {
        throw new Error('Bạn cần đăng nhập để thực hiện thao tác này')
      }

      // Check if user is the challenge owner
      const challenge = await challengeRepository.findOne({ where: { id: challengeId } })
      const isChallengeOwner = challenge?.createdBy !== null && challenge?.createdBy !== undefined && Number(challenge.createdBy) === userId

      // Check if user is the topic author
      const isTopicOwner = topic.createdBy !== null && topic.createdBy !== undefined && topic.createdBy === userId

      // Allow deletion if user is either the challenge owner or the topic owner
      if (!isChallengeOwner && !isTopicOwner) {
        throw new Error('Bạn không có quyền xóa chủ đề thảo luận này')
      }

      await repository.remove(topic)
      return true
    } catch (error) {
      console.error('Error deleting discussion topic:', error)
      throw error
    }
  }

  public async deleteComment(challengeId: string, topicId: string, commentId: number, userId?: number): Promise<boolean> {
    const commentRepository = getChallengeDiscussionCommentRepository()
    const repository = getChallengeDiscussionRepository()
    const challengeRepository = getChallengeRepository()
    
    try {
      const comment = await commentRepository.findOne({ 
        where: { 
          challengeId, 
          topicId, 
          id: commentId 
        } 
      })
      
      if (!comment) {
        return false
      }

      if (userId === undefined) {
        throw new Error('Bạn cần đăng nhập để thực hiện thao tác này')
      }

      // Check if user is the challenge owner
      const challenge = await challengeRepository.findOne({ where: { id: challengeId } })
      const isChallengeOwner = challenge?.createdBy !== null && challenge?.createdBy !== undefined && Number(challenge.createdBy) === userId

      // Check if user is the comment author
      const isCommentOwner = comment.createdBy !== null && comment.createdBy !== undefined && comment.createdBy === userId

      // Allow deletion if user is either the challenge owner or the comment owner
      if (!isChallengeOwner && !isCommentOwner) {
        throw new Error('Bạn không có quyền xóa bình luận này')
      }

      // Delete the comment (cascade will handle replies)
      await commentRepository.remove(comment)
      
      // Update comment count on topic
      const topic = await repository.findOne({ where: { challengeId, id: topicId } })
      if (topic) {
        const commentCount = await commentRepository.count({ where: { topicId } })
        topic.commentCount = commentCount
        await repository.save(topic)
      }
      
      return true
    } catch (error) {
      console.error('Error deleting comment:', error)
      throw error
    }
  }
}
