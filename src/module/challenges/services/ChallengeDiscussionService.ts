import { ChallengeDiscussionTopic } from '@/models/entity/challengeDiscussion.entity'
import { getChallengeDiscussionRepository } from '@/repository/challengeRepo/challenge.repository'
import { QueryFailedError } from 'typeorm'

export interface ChallengeDiscussionListResult {
  pinned: ChallengeDiscussionTopic[]
  topics: ChallengeDiscussionTopic[]
}

type DiscussionViewFilter = 'owned' | 'bookmarks'

interface DiscussionTopicFilters {
  search?: string
  view?: DiscussionViewFilter
}

const FALLBACK_DISCUSSION_TOPICS: ChallengeDiscussionTopic[] = [
  {
    id: 'ml-sprint-intro-thread',
    challengeId: 'private-ml-sprint',
    title: 'Sprint kickoff: share your first impressions and blockers',
    author: {
      name: 'Trang Bui',
      avatarUrl: 'https://i.pravatar.cc/120?img=31',
      roleBadge: 'Host'
    },
    meta: 'Pinned 3d ago • Last reply by Vision Squad',
    commentCount: 9,
    votes: 21,
    pinned: true,
    postedAgo: 'Posted 3 days ago',
    owned: true,
    body: [
      {
        type: 'paragraph',
        content: 'Chào cả đội! Đây là luồng thảo luận để mọi người cập nhật tiến độ, các khó khăn gặp phải và đề xuất hỗ trợ.'
      },
      {
        type: 'heading',
        content: 'Checklist gợi ý'
      },
      {
        type: 'paragraph',
        content:
          '1. Đã truy cập được dataset nội bộ chưa?\n2. Pipeline hiện tại đang dừng ở bước nào?\n3. Cần mentor hỗ trợ về compute hay modeling?'
      }
    ],
    reactions: [
      { label: 'Support', count: 6, emoji: '🤝' },
      { label: 'Coffee', count: 3, emoji: '☕' }
    ],
    comments: [
      {
        id: 'vision-squad',
        author: {
          name: 'Vision Squad',
          avatarUrl: 'https://i.pravatar.cc/120?img=88',
          roleBadge: 'Team'
        },
        postedAgo: 'Đăng 8 giờ trước',
        content: 'Pipeline detection đã chạy ổn, nhưng GPU queue hơi chậm. Có thể tăng thêm 2 node không?',
        likes: 4,
        replies: [
          {
            id: 'ops-lead',
            author: {
              name: 'Huu An',
              avatarUrl: 'https://i.pravatar.cc/120?img=45',
              roleBadge: 'Ops Lead'
            },
            postedAgo: 'Đăng 4 giờ trước',
            content: 'Đã scale lên thêm 1 node, vui lòng thử lại chiều nay nhé!',
            likes: 3
          }
        ]
      },
      {
        id: 'data-guild',
        author: {
          name: 'Data Guild',
          avatarUrl: 'https://i.pravatar.cc/120?img=92'
        },
        postedAgo: 'Đăng 1 ngày trước',
        content: 'Chia sẻ bộ feature store chuẩn hóa cho cả đội tại s3://ai-lab-private/ml-sprint-2025/features.',
        likes: 5
      }
    ],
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
    meta: 'Last comment 2mo ago by Mathis Scaviner',
    commentCount: 178,
    votes: 146,
    pinned: true,
    postedAgo: 'Posted 2 years ago',
    bookmarked: true,
    body: [
      {
        type: 'paragraph',
        content:
          'In addition to this competition forum, you can continue the discussion in our official Kaggle Discord Server here: discord.gg/kaggle.'
      },
      {
        type: 'paragraph',
        content:
          'The Discord is a great place to ask getting started questions, chat about the nuances of this competition, and connect with potential teammates.'
      }
    ],
    reactions: [
      { label: 'Thanks', count: 5, emoji: '👏' },
      { label: 'Party', count: 8, emoji: '🎉' },
      { label: 'Cheer', count: 6, emoji: '😊' }
    ],
    comments: [
      {
        id: 'maryam-sharif',
        author: {
          name: 'Maryam Sharif',
          avatarUrl: 'https://i.pravatar.cc/120?img=54'
        },
        postedAgo: 'Posted a year ago',
        content: 'Thank you for setting this up!',
        likes: 5
      }
    ],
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
    meta: 'Posted 12h ago',
    commentCount: 3,
    votes: 7,
    pinned: false,
    postedAgo: 'Posted 12 hours ago',
    body: [
      {
        type: 'paragraph',
        content:
          'Team mình cân nhắc giữa việc đẩy một mô hình TabNet tối ưu hay thử stacking với gradient boosting. Mọi người đang theo chiến lược nào?'
      }
    ],
    reactions: [{ label: 'Ensemble FTW', count: 2, emoji: '🧠' }],
    comments: [
      {
        id: 'lan-anh',
        author: {
          name: 'Lan Anh',
          avatarUrl: 'https://i.pravatar.cc/120?img=70',
          roleBadge: 'Host'
        },
        postedAgo: 'Đăng 2 giờ trước',
        content: 'Ensemble vẫn cho điểm cao hơn ~0.004. Tuy nhiên nhớ kiểm tra thời gian inference trước khi nộp nhé!',
        likes: 3
      },
      {
        id: 'minh-ng',
        author: {
          name: 'Minh Ng',
          avatarUrl: 'https://i.pravatar.cc/120?img=18'
        },
        postedAgo: 'Đăng 1 giờ trước',
        content: 'Single model + feature store ổn định để tránh rủi ro, tụi mình sẽ merge kết quả nếu còn thời gian.',
        likes: 2
      }
    ],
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
    meta: 'Posted 21d ago',
    commentCount: 6,
    votes: 0,
    pinned: false,
    postedAgo: 'Posted 21 days ago',
    bookmarked: true,
    body: [
      {
        type: 'paragraph',
        content:
          'Sharing a baseline notebook that reached 0.12031 with heavy feature engineering. Open to ideas on blending more models or improving outlier handling.'
      }
    ],
    reactions: [],
    comments: [],
    createdAt: new Date('2025-04-02T09:30:00Z'),
    updatedAt: new Date('2025-04-05T12:10:00Z')
  }
] as ChallengeDiscussionTopic[]

export class ChallengeDiscussionService {
  public async getDiscussionTopics(
    challengeId: string,
    filters: DiscussionTopicFilters = {}
  ): Promise<ChallengeDiscussionListResult | null> {
    const repository = getChallengeDiscussionRepository()
    try {
      const topics = await repository.find({
        where: { challengeId },
        order: { pinned: 'DESC', votes: 'DESC', updatedAt: 'DESC' }
      })

      if (!topics.length) {
        return this.getFallbackTopics(challengeId, filters)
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

  public async getDiscussionTopicById(challengeId: string, topicId: string): Promise<ChallengeDiscussionTopic | null> {
    const repository = getChallengeDiscussionRepository()
    try {
      const topic = await repository.findOne({ where: { challengeId, id: topicId } })
      if (topic) {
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
      pinned: topics.filter((topic) => topic.pinned),
      topics: topics.filter((topic) => !topic.pinned)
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
      topic.meta,
      topic.author?.name,
      topic.body?.map((block) => block.content).join(' ') ?? ''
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
    authorAvatar?: string
  ): Promise<ChallengeDiscussionTopic> {
    const repository = getChallengeDiscussionRepository()
    
    // Generate unique topic ID
    const timestamp = Date.now()
    const topicId = `topic-${challengeId}-${timestamp}`
    
    const topic = repository.create({
      id: topicId,
      challengeId,
      title,
      author: {
        name: authorName,
        avatarUrl: authorAvatar
      },
      meta: 'Posted just now',
      commentCount: 0,
      votes: 0,
      pinned: false,
      postedAgo: 'Posted just now',
      body: [
        {
          type: 'paragraph',
          content
        }
      ],
      reactions: [],
      comments: []
    })
    
    await repository.save(topic)
    return topic
  }
}
