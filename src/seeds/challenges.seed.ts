import {
  Challenge,
  ChallengeDataResources,
  ChallengeOverviewContent,
  ChallengeRulesContent,
  ChallengeStatus
} from '@/models/entity/challenge.entity'
import { ChallengeLeaderboardEntry } from '@/models/entity/challengeLeaderboard.entity'
import { ChallengeCodeMeta } from '@/models/entity/challengeCode.entity'
import { ChallengeData } from '@/models/entity/challengeData.entity'
import { ChallengeModelItem, ChallengeModelMeta } from '@/models/entity/challengeModel.entity'
import { ChallengeOverview } from '@/models/entity/challengeOverview.entity'
import {
  ChallengeNotebook,
  NotebookCommentsDetail,
  NotebookDetail,
  NotebookInputDataset,
  NotebookInputFile,
  NotebookInputSummary,
  NotebookLogsDetail,
  NotebookOutputDetail
} from '@/models/entity/challengeNotebook.entity'
import { AppDataSource } from '@/repository/data-source'

interface ChallengeSeed {
  id: string
  name: string
  description: string
  organizer: string
  phase?: string
  bannerImage?: string
  logo?: string
  tags: string[]
  participantsCount: number
  startDate?: string
  endDate?: string
  status: ChallengeStatus
  isFeatured: boolean
  overviewContent?: Partial<ChallengeOverviewContent>
  dataResources?: Partial<ChallengeDataResources>
  rulesContent?: Partial<ChallengeRulesContent>
  leaderboard?: Array<{ displayName: string; avatarUrl?: string; rank: number }>
  notebooks?: ChallengeNotebookSeed[]
  code?: ChallengeCodeSeed
  models?: ChallengeModelSeed
}

interface ChallengeNotebookSeed {
  id: string
  detail: NotebookDetail
  input?: {
    summary?: NotebookInputSummary
    files?: NotebookInputFile[]
    datasets?: NotebookInputDataset[]
    preview?: string
  }
  output?: NotebookOutputDetail | null
  logs?: NotebookLogsDetail | null
  comments?: NotebookCommentsDetail | null
}

interface ChallengeCodeSeed {
  description?: string
  tabs?: ChallengeCodeMeta['tabs']
  actions?: ChallengeCodeMeta['actions']
  primaryButtons?: ChallengeCodeMeta['primaryButtons']
  modalTitle?: string
  modalDescription?: string
  searchPlaceholder?: string
}

interface ChallengeModelSeed {
  description?: string
  searchPlaceholder?: string
  primaryButtons?: ChallengeModelMeta['primaryButtons']
  tabs?: ChallengeModelMeta['tabs']
  actions?: ChallengeModelMeta['actions']
  modalTitle?: string
  modalDescription?: string
  models?: ChallengeModelItem[]
}

const NOTEBOOK_INPUT_PREVIEW = `MSSubClass: Identifies the type of dwelling involved in the sale.

20  1-STORY 1946 & NEWER ALL STYLES
30  1-STORY 1945 & OLDER
40  1-STORY W/FINISHED ATTIC ALL AGES
50  1-1/2 STORY FINISHED ALL AGES
60  2-STORY 1946 & NEWER
70  2-STORY 1945 & OLDER
75  2-1/2 STORY ALL AGES
80  SPLIT OR MULTI-LEVEL
85  SPLIT FOYER
90  DUPLEX - ALL STYLES AND AGES
120 1-STORY PUD (Planned Unit Development) - 1946 & NEWER
150 1-1/2 STORY PUD - ALL AGES
160 2-STORY PUD - 1946 & NEWER
180 PUD - MULTILEVEL - INCL SPLIT LEV/FOYER
190 2 FAMILY CONVERSION - ALL STYLES AND AGES

MSZoning: Identifies the general zoning classification of the sale.`

const DEFAULT_OVERVIEW_CONTENT: ChallengeOverviewContent = {
  tagline: 'Khám phá phòng thí nghiệm dữ liệu chuyên sâu',
  summary:
    'Các thử thách được thiết kế theo tình huống thật, giúp đội thi xây dựng pipeline hoàn chỉnh từ thu thập dữ liệu đến tối ưu mô hình.',
  overviewParagraphs: [
    'Ban tổ chức cung cấp dữ liệu chuẩn hóa cùng hướng dẫn chi tiết cho từng vòng thi.',
    'Tất cả bài nộp được chấm tự động và phản hồi ngay để đội thi cải thiện chiến lược.'
  ],
  descriptionParagraphs: [
    'Mỗi vòng thi tập trung vào một kỹ năng cốt lõi ở môi trường dữ liệu thực tế.',
    'Đội thi được phép nộp nhiều lần và theo dõi tiến độ trên bảng xếp hạng trực tiếp.'
  ],
  evaluationCriteria: [
    {
      title: 'Điểm kỹ thuật',
      weight: '70%',
      description: 'Đánh giá chất lượng mô hình, độ chính xác và tính ổn định của giải pháp.'
    },
    {
      title: 'Tài liệu & trình bày',
      weight: '30%',
      description: 'Yêu cầu báo cáo rõ ràng, trích dẫn nguồn và khả năng tái lập kết quả.'
    }
  ],
  timeline: [
    {
      title: 'Khởi động',
      date: '2024-01-01',
      status: 'completed',
      description: 'Công bố đề bài, phát hành bộ dữ liệu và tài liệu hướng dẫn.'
    },
    {
      title: 'Vòng chính',
      date: '2024-02-01',
      status: 'active',
      description: 'Các đội hoàn thiện pipeline, gửi bài nộp và nhận phản hồi chấm điểm.'
    },
    {
      title: 'Chung kết',
      date: '2024-03-01',
      status: 'upcoming',
      description: 'Đánh giá cuối cùng và trao giải cho các đội có thành tích cao nhất.'
    }
  ],
  codeRequirements: [
    'Nộp đầy đủ notebook hoặc mã nguồn tái hiện được kết quả.',
    'Đảm bảo đặt random seed và mô tả rõ hyperparameter.',
    'Không hard-code đáp án hoặc sử dụng dữ liệu ngoài phạm vi cho phép.'
  ],
  awards: [
    {
      title: 'Giải Nhất',
      prize: '100.000.000₫',
      description: 'Đội có tổng điểm cao nhất và báo cáo đáp ứng chuẩn kỹ thuật.'
    },
    {
      title: 'Giải Nhì',
      prize: '50.000.000₫',
      description: 'Đội đứng thứ hai với giải pháp ổn định, tài liệu rõ ràng.'
    },
    {
      title: 'Giải Ba',
      prize: '30.000.000₫',
      description: 'Đội đứng thứ ba với ý tưởng đổi mới, trình bày thuyết phục.'
    }
  ],
  metrics: [
    { label: 'Đội đăng ký', value: '500+', helper: 'Tổng đội hợp lệ' },
    { label: 'Bài nộp', value: '3.200', helper: 'Được chấm tự động' },
    { label: 'Thời lượng', value: '6 tuần' },
    { label: 'Các vòng', value: '3 vòng kỹ thuật' }
  ],
  verification: {
    required: true,
    message: 'Bạn cần xác minh thông tin đội thi trước khi nộp bài.',
    cta: 'Xác minh ngay'
  },
  host: 'Phòng Thí Nghiệm Dữ Liệu',
  prizePool: '180.000.000₫',
  startDate: '2024-01-01',
  closeDate: '2024-03-01',
  mergerDate: '2024-02-20'
}

const DEFAULT_DATA_RESOURCES: ChallengeDataResources = {
  datasetDescription:
    'Bộ dữ liệu gồm tập huấn luyện, tập kiểm tra và tài liệu mô tả, phục vụ việc xây dựng mô hình và dashboard.',
  datasetFiles: [
    { name: 'train.csv', description: 'Tập huấn luyện với nhãn mục tiêu đầy đủ.' },
    { name: 'test.csv', description: 'Tập kiểm tra để tạo dự đoán gửi lên leaderboard.' },
    { name: 'data_dictionary.json', description: 'Danh mục các trường dữ liệu và kiểu dữ liệu.' },
    { name: 'sample_submission.csv', description: 'Mẫu định dạng file nộp bài.' }
  ],
  dataFields: [
    { name: 'id', description: 'Định danh mẫu.' },
    { name: 'feature_*', description: 'Các đặc trưng đầu vào sau tiền xử lý.' },
    { name: 'target', description: 'Trường mục tiêu (chỉ có ở train).' }
  ],
  dataExplorerFiles: [
    { name: 'train.csv', type: 'CSV', size: '520 kB' },
    { name: 'test.csv', type: 'CSV', size: '210 kB' },
    { name: 'data_dictionary.json', type: 'JSON', size: '12 kB' }
  ],
  summary: [
    { label: 'Files', value: '4 files' },
    { label: 'Size', value: '750 kB' },
    { label: 'Type', value: 'csv, json' }
  ],
  metadata: [
    { label: 'License', value: 'CC BY 4.0', href: 'https://creativecommons.org/licenses/by/4.0/' },
    { label: 'Rows', value: '50.000' }
  ],
  downloadCommand: 'kaggle competitions download -c data-lab-2025',
  banner: {
    title: 'Điều khoản dữ liệu',
    description: 'Bạn cần đồng ý điều khoản chia sẻ dữ liệu để tải trọn bộ dataset.',
    buttonLabel: 'Đồng ý & tải xuống'
  },
  actions: {
    joinLabel: 'Tham gia thử thách',
    downloadAllLabel: 'Tải tất cả'
  }
}

const DEFAULT_RULES_CONTENT: ChallengeRulesContent = {
  summary: 'Các đội thi phải tuân thủ quy định bảo mật dữ liệu và chuẩn mực cộng đồng.',
  reportNotice: {
    title: 'Báo cáo vi phạm',
    description: 'Liên hệ ban tổ chức khi phát hiện hành vi gian lận hoặc vi phạm quy ước.',
    actionLabel: 'Gửi báo cáo'
  },
  participationRules: [
    'Mỗi đội tối đa 3 thành viên, đăng ký bằng email hợp lệ.',
    'Giới hạn 5 lần nộp bài mỗi ngày, lấy điểm cao nhất.',
    'Báo cáo phải mô tả rõ phương pháp, không sử dụng dữ liệu bị cấm.'
  ],
  ethics: [
    'Không tấn công cơ sở hạ tầng hoặc gây ảnh hưởng đến đội khác.',
    'Không sao chép bài nộp từ nguồn không được phép.',
    'Tôn trọng quyết định cuối cùng của ban tổ chức.'
  ],
  commitments: [
    { title: 'Tuân thủ điều khoản', description: 'Đồng ý xử lý dữ liệu theo quy định và luật pháp.' },
    { title: 'Chia sẻ kiến thức', description: 'Sẵn sàng xuất bản notebook đạt giải trong vòng 48 giờ.' }
  ]
}

const withOverviewDefaults = (overrides: Partial<ChallengeOverviewContent> = {}): ChallengeOverviewContent => ({
  ...DEFAULT_OVERVIEW_CONTENT,
  ...overrides,
  tagline: overrides.tagline ?? DEFAULT_OVERVIEW_CONTENT.tagline,
  summary: overrides.summary ?? DEFAULT_OVERVIEW_CONTENT.summary,
  overviewParagraphs: overrides.overviewParagraphs ?? DEFAULT_OVERVIEW_CONTENT.overviewParagraphs,
  descriptionParagraphs: overrides.descriptionParagraphs ?? DEFAULT_OVERVIEW_CONTENT.descriptionParagraphs,
  evaluationCriteria: overrides.evaluationCriteria ?? DEFAULT_OVERVIEW_CONTENT.evaluationCriteria,
  timeline: overrides.timeline ?? DEFAULT_OVERVIEW_CONTENT.timeline,
  codeRequirements: overrides.codeRequirements ?? DEFAULT_OVERVIEW_CONTENT.codeRequirements,
  awards: overrides.awards ?? DEFAULT_OVERVIEW_CONTENT.awards,
  metrics: overrides.metrics ?? DEFAULT_OVERVIEW_CONTENT.metrics,
  verification: overrides.verification
    ? { ...DEFAULT_OVERVIEW_CONTENT.verification, ...overrides.verification }
    : DEFAULT_OVERVIEW_CONTENT.verification,
  host: overrides.host ?? DEFAULT_OVERVIEW_CONTENT.host,
  prizePool: overrides.prizePool ?? DEFAULT_OVERVIEW_CONTENT.prizePool,
  startDate: overrides.startDate ?? DEFAULT_OVERVIEW_CONTENT.startDate,
  closeDate: overrides.closeDate ?? DEFAULT_OVERVIEW_CONTENT.closeDate,
  mergerDate: overrides.mergerDate ?? DEFAULT_OVERVIEW_CONTENT.mergerDate
})

const withDataResourcesDefaults = (
  overrides: Partial<ChallengeDataResources> = {}
): ChallengeDataResources => ({
  ...DEFAULT_DATA_RESOURCES,
  ...overrides,
  datasetDescription: overrides.datasetDescription ?? DEFAULT_DATA_RESOURCES.datasetDescription,
  datasetFiles: overrides.datasetFiles ?? DEFAULT_DATA_RESOURCES.datasetFiles,
  dataFields: overrides.dataFields ?? DEFAULT_DATA_RESOURCES.dataFields,
  dataExplorerFiles: overrides.dataExplorerFiles ?? DEFAULT_DATA_RESOURCES.dataExplorerFiles,
  summary: overrides.summary ?? DEFAULT_DATA_RESOURCES.summary,
  metadata: overrides.metadata ?? DEFAULT_DATA_RESOURCES.metadata,
  downloadCommand: overrides.downloadCommand ?? DEFAULT_DATA_RESOURCES.downloadCommand,
  banner: overrides.banner ? { ...DEFAULT_DATA_RESOURCES.banner, ...overrides.banner } : DEFAULT_DATA_RESOURCES.banner,
  actions: overrides.actions
    ? { ...DEFAULT_DATA_RESOURCES.actions, ...overrides.actions }
    : DEFAULT_DATA_RESOURCES.actions
})

const withRulesDefaults = (overrides: Partial<ChallengeRulesContent> = {}): ChallengeRulesContent => ({
  ...DEFAULT_RULES_CONTENT,
  ...overrides,
  summary: overrides.summary ?? DEFAULT_RULES_CONTENT.summary,
  reportNotice: overrides.reportNotice
    ? { ...DEFAULT_RULES_CONTENT.reportNotice, ...overrides.reportNotice }
    : DEFAULT_RULES_CONTENT.reportNotice,
  participationRules: overrides.participationRules ?? DEFAULT_RULES_CONTENT.participationRules,
  ethics: overrides.ethics ?? DEFAULT_RULES_CONTENT.ethics,
  commitments: overrides.commitments ?? DEFAULT_RULES_CONTENT.commitments
})

const DEFAULT_CODE_META: ChallengeCodeSeed = {
  description:
    'Khám phá notebook nổi bật của cộng đồng cho thử thách này, sao chép để chỉnh sửa và theo dõi các bài bạn đã lưu.',
  tabs: [
    { value: 'all', label: 'All' },
    { value: 'yours', label: 'Your Work' },
    { value: 'shared', label: 'Shared With You' },
    { value: 'bookmarks', label: 'Bookmarks' }
  ],
  actions: [
    { type: 'copy_edit', label: 'Copy and edit in notebooks' },
    { type: 'download', label: 'Download' },
    { type: 'add_collection', label: 'Add to collection' },
    { type: 'bookmark', label: 'Bookmark' }
  ],
  primaryButtons: {
    newNotebook: '+ New Notebook',
    filters: 'Filters'
  },
  modalTitle: 'Notebook actions',
  modalDescription: 'Choose what you want to do with notebook này.',
  searchPlaceholder: 'Search notebooks'
}

const withCodeDefaults = (overrides: ChallengeCodeSeed = {}): Required<ChallengeCodeSeed> => ({
  description: overrides.description ?? DEFAULT_CODE_META.description!,
  tabs: overrides.tabs ?? (DEFAULT_CODE_META.tabs ?? []),
  actions: overrides.actions ?? (DEFAULT_CODE_META.actions ?? []),
  primaryButtons: overrides.primaryButtons ?? DEFAULT_CODE_META.primaryButtons ?? {},
  modalTitle: overrides.modalTitle ?? DEFAULT_CODE_META.modalTitle ?? '',
  modalDescription: overrides.modalDescription ?? DEFAULT_CODE_META.modalDescription ?? '',
  searchPlaceholder: overrides.searchPlaceholder ?? DEFAULT_CODE_META.searchPlaceholder ?? ''
})

const DEFAULT_MODEL_META: ChallengeModelSeed = {
  description: 'Khám phá và tái sử dụng các mô hình tốt nhất cho thử thách {challengeName}.',
  searchPlaceholder: 'Search models',
  primaryButtons: { create: '+ Create Model', filters: 'Filters' },
  tabs: [
    { value: 'all', label: 'All' },
    { value: 'yours', label: 'Your Work' },
    { value: 'shared', label: 'Shared With You' }
  ],
  actions: [
    { type: 'new_model', label: 'New notebook' },
    { type: 'download', label: 'Download' }
  ],
  modalTitle: 'Model actions',
  modalDescription: 'Thao tác với {modelName}.',
  models: []
}

const withModelsDefaults = (overrides: ChallengeModelSeed = {}): Required<ChallengeModelSeed> => ({
  description: overrides.description ?? DEFAULT_MODEL_META.description ?? '',
  searchPlaceholder: overrides.searchPlaceholder ?? DEFAULT_MODEL_META.searchPlaceholder ?? 'Search models',
  primaryButtons: overrides.primaryButtons ?? DEFAULT_MODEL_META.primaryButtons ?? {},
  tabs: overrides.tabs ?? (DEFAULT_MODEL_META.tabs ?? []),
  actions: overrides.actions ?? (DEFAULT_MODEL_META.actions ?? []),
  modalTitle: overrides.modalTitle ?? DEFAULT_MODEL_META.modalTitle ?? 'Model actions',
  modalDescription: overrides.modalDescription ?? DEFAULT_MODEL_META.modalDescription ?? 'Thao tác với {modelName}.',
  models: overrides.models ?? (DEFAULT_MODEL_META.models ?? [])
})

const NOTEBOOK_INPUT_FILES: NotebookInputFile[] = [
  { name: 'data_description.txt', size: '13.37 kB', type: 'text', isActive: true },
  { name: 'sample_submission.csv', size: '1.31 kB', type: 'csv' },
  { name: 'test.csv', size: '270.56 kB', type: 'csv' },
  { name: 'train.csv', size: '671.15 kB', type: 'csv' }
]

const NOTEBOOK_INPUT_DATASETS: NotebookInputDataset[] = [
  {
    name: 'train.csv',
    description: 'Training data · 1,460 rows · 81 columns (Id + SalePrice + features)',
    size: '671.15 kB'
  },
  {
    name: 'test.csv',
    description: 'Test data · 1,458 rows · 80 feature columns (no SalePrice)',
    size: '270.56 kB'
  },
  {
    name: 'sample_submission.csv',
    description: 'Submission template with example predictions',
    size: '1.31 kB'
  }
]

const NOTEBOOK_INPUT_SUMMARY: NotebookInputSummary = {
  dataset: 'House Prices - Advanced Regression Techniques',
  totalSize: '957.39 kB'
}

const NOTEBOOK_OUTPUTS: Record<string, NotebookOutputDetail> = {
  tfdf: {
    description: 'Outputs generated after training TensorFlow Decision Forests on the house prices dataset.',
    command: 'kaggle kernels output gusthema/house-prices-prediction-using-tfdf -p /path/to/dest',
    destinationHint: 'Thay /path/to/dest bằng thư mục bạn muốn lưu file trên máy.',
    lastUpdated: 'Xuất lần cuối: 2 năm trước',
    totalSize: '42.17 kB',
    files: [
      {
        name: 'submission_tfdf.csv',
        size: '34.28 kB',
        type: 'csv',
        description: 'File dự đoán SalePrice đã chuẩn hoá để nộp lên leaderboard.',
        updatedAt: 'Cập nhật cùng lần chạy notebook gần nhất.'
      },
      {
        name: 'feature_importance.png',
        size: '7.89 kB',
        type: 'png',
        description: 'Biểu đồ tầm quan trọng của đặc trưng được vẽ từ inspector.',
        updatedAt: 'Cập nhật cùng lần chạy notebook gần nhất.'
      }
    ]
  },
  torch: {
    description: 'Hai file submission được ensemble từ mô hình PyTorch và TensorFlow.',
    command: 'kaggle kernels output jenny-kim/house-price-prediction-dual-pipeline -p /tmp/output',
    destinationHint: 'Sử dụng đường dẫn thư mục rỗng trước khi tải về để tránh ghi đè.',
    lastUpdated: 'Xuất lần cuối: 4 ngày trước',
    totalSize: '88.4 kB',
    files: [
      {
        name: 'torch_submission.csv',
        size: '44.1 kB',
        type: 'csv',
        description: 'Kết quả dự đoán từ mô hình PyTorch Lightning.',
        updatedAt: 'Cập nhật lần build gần nhất.'
      },
      {
        name: 'tf_submission.csv',
        size: '44.3 kB',
        type: 'csv',
        description: 'Kết quả dự đoán từ mô hình TensorFlow.',
        updatedAt: 'Cập nhật lần build gần nhất.'
      }
    ]
  }
}

const NOTEBOOK_LOGS: Record<string, NotebookLogsDetail> = {
  tfdf: {
    status: 'success',
    statusMessage: 'Notebook completed and exported submission_tfdf.csv',
    runtime: '00:01:24',
    accelerator: 'CPU (2 cores)',
    environment: {
      name: 'Kaggle Python 3.7 · TPU disabled',
      linkLabel: 'Môi trường notebook',
      linkUrl: 'https://www.kaggle.com/code/gusthema/house-prices-prediction-using-tfdf/settings'
    },
    outputSize: '42.17 kB',
    downloadUrl: 'https://www.kaggle.com/code/gusthema/house-prices-prediction-using-tfdf/log',
    entries: [
      { time: '0.0s', step: 1, message: '[KaggleKernel] Starting execution in public mode…' },
      { time: '2.4s', step: 2, message: 'Installing tensorflow-decision-forests==1.8.1' },
      { time: '19.8s', step: 3, message: 'Importing libraries and loading dataset (1,460 rows, 81 columns)' },
      { time: '48.2s', step: 4, message: 'Training RandomForestModel with 300 trees…' },
      { time: '71.5s', step: 5, message: 'Out-of-bag evaluation: RMSE 0.123, R² 0.91' },
      { time: '83.9s', step: 6, message: 'Writing submission_tfdf.csv and feature_importance.png to /kaggle/working' }
    ]
  },
  torch: {
    status: 'running',
    statusMessage: 'Queued for execution on GPU - expected start in ~2 minutes',
    runtime: '—',
    accelerator: 'GPU T4 (requested)',
    environment: {
      name: 'Kaggle Python 3.10 · PyTorch / TensorFlow',
      linkLabel: 'Thông tin môi trường',
      linkUrl: 'https://www.kaggle.com/code/jenny-kim/house-price-prediction-dual-pipeline/settings'
    },
    outputSize: '—',
    entries: [
      { time: '0.0s', step: 1, message: 'Notebook queued. Waiting for available GPU worker…' }
    ]
  }
}

const NOTEBOOK_COMMENTS: Record<string, NotebookCommentsDetail> = {
  tfdf: {
    total: 4,
    appreciationTotal: 2,
    comments: [
      {
        id: 'mustafa-emre-gok',
        author: { name: 'Mustafa Emre Gök', avatarUrl: 'https://i.pravatar.cc/120?img=48' },
        postedAgo: 'Đăng 4 tháng trước',
        version: 'Version 2 of 2',
        content: 'Notebook rất hữu ích, rõ ràng từng bước. Cảm ơn tác giả!',
        likes: 5,
        reactions: [
          { type: 'heart', count: 1 },
          { type: 'celebrate', count: 1 }
        ],
        replies: [
          {
            id: 'gusthema',
            author: { name: 'Gusthema', avatarUrl: 'https://i.pravatar.cc/120?img=27' },
            postedAgo: 'Đăng 3 tháng trước',
            version: 'Version 2 of 2',
            content: 'Cảm ơn bạn đã ghé xem và phản hồi!',
            likes: 2
          }
        ]
      },
      {
        id: 'tamanna-fardusy',
        author: { name: 'Tamanna Fardusy', avatarUrl: 'https://i.pravatar.cc/120?img=25' },
        postedAgo: 'Đăng 2 năm trước',
        version: 'Version 2 of 2',
        content: 'Đúng thứ mình cần để nhập môn Decision Forests.',
        likes: 6,
        reactions: [{ type: 'heart', count: 3 }]
      },
      {
        id: 'wriloant',
        author: { name: 'Wriloant', avatarUrl: 'https://i.pravatar.cc/120?img=16' },
        postedAgo: 'Đăng 4 tháng trước',
        version: 'Version 2 of 2',
        content: 'Bạn có thử fine-tune số lượng cây chưa? Mình muốn giảm thời gian train.',
        likes: 0
      }
    ]
  }
}

const NOTEBOOK_DETAILS: Record<string, NotebookDetail> = {
  tfdf: {
    id: 'tfdf',
    title: 'House Prices Prediction using TFDF',
    author: 'Carlos Muñoz',
    updatedAt: 'Cập nhật 2 năm trước',
    comments: 660,
    score: '12.8k',
    medal: 'gold',
    pinned: true,
    visibility: 'all',
    avatarUrl: 'https://i.pravatar.cc/120?img=15',
    competition: 'House Prices - Advanced Regression Techniques',
    views: '504,403 lượt xem',
    votes: '12,856',
    runtime: '18s',
    language: 'Python',
    tags: ['TensorFlow', 'Decision Forests', 'Tabular'],
    summary:
      'Notebook này hướng dẫn bạn xây dựng mô hình Random Forest bằng TensorFlow Decision Forests để dự đoán giá nhà.',
    sections: [
      {
        id: 'import',
        heading: 'Import libraries',
        type: 'code',
        content: `import tensorflow as tf
import tensorflow_decision_forests as tfdf
import pandas as pd
import seaborn as sns
import matplotlib.pyplot as plt

print("TensorFlow", tf.__version__)
print("TF-DF", tfdf.__version__)`,
        language: 'python'
      },
      {
        id: 'load-data',
        heading: 'Load dataset',
        type: 'code',
        content: `train_path = '../input/house-prices-advanced-regression-techniques/train.csv'
data = pd.read_csv(train_path)
print(data.shape)
data.head(3)`,
        language: 'python'
      },
      {
        id: 'eda',
        heading: 'Quick EDA',
        type: 'markdown',
        content: 'Tạo biểu đồ phân phối SalePrice, kiểm tra missing value và chuẩn hoá dữ liệu trước khi huấn luyện.'
      },
      {
        id: 'train',
        heading: 'Train model',
        type: 'code',
        content: `dataset = tfdf.keras.pd_dataframe_to_tf_dataset(
    data.drop('Id', axis=1),
    label='SalePrice'
)

model = tfdf.keras.RandomForestModel()
model.fit(dataset)
model.make_inspector().evaluation()`,
        language: 'python'
      },
      {
        id: 'submission',
        heading: 'Create submission',
        type: 'markdown',
        content: 'Sau khi huấn luyện, tạo submission_tfdf.csv bằng cách dự đoán trên tập test và ghi file CSV.'
      }
    ],
    collaborators: [
      { name: 'Gusthema', role: 'Owner', avatarUrl: 'https://i.pravatar.cc/120?img=27' },
      { name: 'Kin', role: 'Editor', avatarUrl: 'https://i.pravatar.cc/120?img=45' }
    ]
  },
  torch: {
    id: 'torch',
    title: 'House price prediction - PyTorch và TensorFlow',
    author: 'Jenny Kim',
    updatedAt: 'Cập nhật 1 ngày trước',
    comments: 0,
    score: '3.4k',
    visibility: ['all', 'shared'],
    avatarUrl: 'https://i.pravatar.cc/120?img=24',
    competition: 'House Prices - Advanced Regression Techniques',
    views: '25,301 lượt xem',
    votes: '3,412',
    runtime: '32s',
    language: 'Python',
    tags: ['PyTorch', 'TensorFlow', 'Ensemble'],
    summary: 'So sánh hai pipeline PyTorch và TensorFlow với cùng preprocessing để đánh giá hiệu quả.',
    sections: [
      {
        id: 'overview',
        heading: 'Overview',
        type: 'markdown',
        content: 'Thiết lập hai pipeline độc lập, sau đó ensemble kết quả dự đoán.'
      },
      {
        id: 'imports',
        heading: 'Imports',
        type: 'code',
        language: 'python',
        content: `import torch
from torch import nn
import tensorflow as tf
import pandas as pd`
      },
      {
        id: 'training-loop',
        heading: 'Training loops',
        type: 'code',
        language: 'python',
        content: `# PyTorch training loop (simplified)
for epoch in range(25):
    optimizer.zero_grad()
    preds = model(batch_x)
    loss = criterion(preds, batch_y)
    loss.backward()
    optimizer.step()`
      }
    ],
    collaborators: [{ name: 'Jenny Kim', role: 'Owner', avatarUrl: 'https://i.pravatar.cc/120?img=24' }]
  },
  'decision-trees': {
    id: 'decision-trees',
    title: 'cs209-week-6-decision-trees',
    author: 'Trần Anh',
    updatedAt: 'Cập nhật 2 ngày trước',
    comments: 0,
    score: '2.1k',
    visibility: ['all', 'yours'],
    avatarUrl: 'https://i.pravatar.cc/120?img=32',
    competition: 'House Prices - Advanced Regression Techniques',
    views: '12,200 lượt xem',
    votes: '1,120',
    runtime: '11s',
    language: 'Python',
    tags: ['Scikit-Learn', 'Decision Tree'],
    summary: 'Notebook dành cho sinh viên CS209 luyện tập decision tree và pruning cơ bản.',
    sections: [
      {
        id: 'objective',
        heading: 'Mục tiêu',
        type: 'markdown',
        content: 'Huấn luyện mô hình DecisionTreeRegressor với GridSearchCV để tối ưu độ sâu.'
      },
      {
        id: 'model',
        heading: 'Huấn luyện',
        type: 'code',
        content: `from sklearn.tree import DecisionTreeRegressor
from sklearn.model_selection import GridSearchCV

params = {"max_depth": [6, 8, 10], "min_samples_split": [4, 6, 8]}
grid = GridSearchCV(DecisionTreeRegressor(random_state=42), params, cv=5)
grid.fit(X_train, y_train)
grid.best_params_`,
        language: 'python'
      }
    ],
    collaborators: [{ name: 'CS209 Teaching Team', role: 'Reviewer' }]
  },
  top80: {
    id: 'top80',
    title: 'Notebook - House Price Prediction (Top 80 Rank)',
    author: 'Evelyn Zhou',
    updatedAt: 'Cập nhật 4 ngày trước',
    comments: 1,
    score: '11',
    visibility: ['all', 'bookmarks'],
    avatarUrl: 'https://i.pravatar.cc/120?img=40',
    competition: 'House Prices - Advanced Regression Techniques',
    views: '4,520 lượt xem',
    votes: '387',
    runtime: '24s',
    language: 'Python',
    tags: ['Gradient Boosting', 'Feature Engineering'],
    summary: 'Pipeline đạt thứ hạng top 80 với LightGBM và target encoding.',
    sections: [
      {
        id: 'feature-engineering',
        heading: 'Feature engineering',
        type: 'markdown',
        content: 'Áp dụng target encoding cho Neighborhood và tạo đặc trưng tương tác.'
      },
      {
        id: 'lightgbm',
        heading: 'Train LightGBM',
        type: 'code',
        content: `import lightgbm as lgb
train_ds = lgb.Dataset(X_train, label=y_train)
params = {"objective": "regression", "metric": "rmse", "num_leaves": 64}
model = lgb.train(params, train_ds, num_boost_round=1200)
model.best_iteration`,
        language: 'python'
      }
    ],
    collaborators: [{ name: 'Evelyn Zhou', role: 'Owner', avatarUrl: 'https://i.pravatar.cc/120?img=40' }]
  },
  'vision-baseline': {
    id: 'vision-baseline',
    title: 'PCB Vision Baseline - YOLOv8',
    author: 'Lan Anh',
    updatedAt: 'Cập nhật 2 ngày trước',
    comments: 8,
    score: '2.6k',
    visibility: ['all', 'yours'],
    avatarUrl: 'https://i.pravatar.cc/120?img=70',
    competition: 'PRIVATE - AI LAB SPRINT 2025',
    views: '9,420 lượt xem',
    votes: '1,204',
    runtime: '11m 24s',
    language: 'Python',
    tags: ['YOLOv8', 'Computer Vision', 'MLOps'],
    summary: 'Baseline chuẩn hoá pipeline huấn luyện YOLOv8 trên dữ liệu lỗi PCB với augmentations và metrics nội bộ.',
    sections: [
      {
        id: 'setup',
        heading: 'Thiết lập môi trường',
        type: 'code',
        language: 'python',
        content: `!pip install ultralytics==8.1.0\nimport yaml\nfrom ultralytics import YOLO`
      },
      {
        id: 'train',
        heading: 'Huấn luyện mô hình',
        type: 'code',
        language: 'python',
        content: `model = YOLO('yolov8m.yaml')\nmodel.train(data='pcb.yaml', epochs=80, imgsz=1024, batch=8, device=0)`
      },
      {
        id: 'export',
        heading: 'Xuất mô hình',
        type: 'markdown',
        content: 'Sau khi đạt mAP 0.956, export sang onnx để phục vụ inference thời gian thực.'
      }
    ],
    collaborators: [
      { name: 'Lan Anh', role: 'Owner', avatarUrl: 'https://i.pravatar.cc/120?img=70' },
      { name: 'Huyền Lab', role: 'Evaluator', avatarUrl: 'https://i.pravatar.cc/120?img=72' }
    ]
  },
  'deployment-playbook': {
    id: 'deployment-playbook',
    title: 'Deployment Playbook - Jetson Inference',
    author: 'Ngọc Lê',
    updatedAt: 'Cập nhật 10 giờ trước',
    comments: 3,
    score: '940',
    visibility: ['all', 'shared'],
    avatarUrl: 'https://i.pravatar.cc/120?img=74',
    competition: 'PRIVATE - AI LAB SPRINT 2025',
    views: '4,102 lượt xem',
    votes: '612',
    runtime: '6m 40s',
    language: 'Python',
    tags: ['Deployment', 'MLOps', 'Jetson'],
    summary: 'Playbook triển khai mô hình nhận diện lỗi lên NVIDIA Jetson với TensorRT và giám sát Prometheus.',
    sections: [
      {
        id: 'convert',
        heading: 'Chuyển đổi TensorRT',
        type: 'code',
        language: 'python',
        content: `import tensorrt as trt\nimport onnx\n\nonnx_path = 'runs/detect/train/weights/best.onnx'\nengine_path = 'runs/engine/best.plan'`
      },
      {
        id: 'docker',
        heading: 'Dockerfile sản xuất',
        type: 'markdown',
        content: 'Dockerfile sử dụng L4T-base, cài TensorRT runtime và stream inference qua gRPC.'
      },
      {
        id: 'monitor',
        heading: 'Giám sát',
        type: 'markdown',
        content: 'Prometheus exporter theo dõi FPS, latency, GPU utilisation và gửi cảnh báo Slack.'
      }
    ],
    collaborators: [
      { name: 'Ngọc Lê', role: 'Owner', avatarUrl: 'https://i.pravatar.cc/120?img=74' },
      { name: 'AI Ops Team', role: 'Reviewer' }
    ]
  }
}

const challenges: ChallengeSeed[] = [
  {
    id: 'lap-trinh-tre-2025-final',
    name: 'Lập Trình Trẻ',
    description:
      'Vòng chung kết toàn quốc dành cho học sinh THCS với chuỗi thử thách tư duy thuật toán, lập trình và trình bày sản phẩm.',
    organizer: 'Phòng Thí Nghiệm Dữ Liệu',
    phase: 'Vòng 3 - Chung kết - Khối THCS',
    bannerImage: 'https://images.unsplash.com/photo-1545239351-1141bd82e8a6?auto=format&fit=crop&w=1600&q=80',
    logo: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=96&q=80',
    tags: ['C++', 'Python', 'Java'],
    participantsCount: 342,
    startDate: '2025-06-01',
    endDate: '2025-07-26',
    status: ChallengeStatus.ENDED,
    isFeatured: true,
    overviewContent: {
      tagline: 'Chung kết lập trình tuổi trẻ - bứt phá ý tưởng công nghệ',
      summary:
        'Top 20 đội xuất sắc toàn quốc hội tụ tại TP.HCM để hoàn thiện sản phẩm giải quyết bài toán giáo dục số thực tế do ban tổ chức đưa ra.',
      overviewParagraphs: [
        'Chủ đề năm 2025 tập trung vào xây dựng trợ lý học tập ứng dụng AI giúp cá nhân hóa lộ trình ôn luyện.',
        'Các đội thi có 36 giờ onsite để hoàn thành sản phẩm, chuẩn bị báo cáo và thuyết trình trước hội đồng doanh nghiệp.'
      ],
      descriptionParagraphs: [
        'Ngày 1: Ban tổ chức briefing đề bài chi tiết, cung cấp bộ API giáo dục và yêu cầu tích hợp.',
        'Ngày 2: Các đội hoàn thiện mô hình khuyến nghị, viết tài liệu triển khai và chuẩn bị demo.',
        'Ngày 3: Thuyết trình chung kết, demo trực tiếp và trả lời phản biện từ hội đồng chuyên gia.'
      ],
      evaluationCriteria: [
        {
          title: 'Điểm kỹ thuật',
          weight: '60%',
          description: 'Khả năng xử lý dữ liệu người học, độ chính xác của mô hình gợi ý và chất lượng mã nguồn.'
        },
        {
          title: 'Tính trải nghiệm',
          weight: '25%',
          description: 'Giao diện trực quan, câu chuyện sản phẩm rõ ràng và khả năng mở rộng.'
        },
        {
          title: 'Thuyết trình',
          weight: '15%',
          description: 'Nội dung slide, phong thái trình bày và câu trả lời phản biện.'
        }
      ],
      timeline: [
        {
          title: 'Khởi động & đăng ký',
          date: '2025-04-10',
          status: 'completed',
          description: 'Công bố đề thi sơ loại trực tuyến và nhận hồ sơ đội thi trên toàn quốc.'
        },
        {
          title: 'Bootcamp kỹ thuật',
          date: '2025-06-05',
          status: 'completed',
          description: '12 workshop trực tuyến giúp đội thi chuẩn bị kỹ năng dữ liệu và thiết kế sản phẩm.'
        },
        {
          title: 'Chung kết trực tiếp',
          date: '2025-07-25',
          status: 'completed',
          description: 'Trình bày sản phẩm trước hội đồng cùng phiên networking với doanh nghiệp edtech.'
        }
      ],
      codeRequirements: [
        'Nộp repository GitHub chứa mã nguồn backend, frontend và notebook mô hình.',
        'Đính kèm tài liệu hướng dẫn triển khai trong thư mục docs.',
        'Cung cấp tập dữ liệu giả lập (<=5MB) minh họa luồng xử lý chính.'
      ],
      awards: [
        { title: 'Hạng Nhất', prize: '120.000.000₫', description: 'Đội đạt điểm tổng cao nhất và có sản phẩm chạy ổn định.' },
        { title: 'Ý tưởng sáng tạo', prize: '30.000.000₫', description: 'Tôn vinh giải pháp có góc tiếp cận mới, giải quyết đúng pain-point.' },
        { title: 'Trình bày ấn tượng', prize: '20.000.000₫', description: 'Đội có phần demo và slide thuyết phục nhất.' }
      ],
      metrics: [
        { label: 'Đội tham gia', value: '342', helper: 'Từ 58 tỉnh thành' },
        { label: 'Workshop hỗ trợ', value: '12 buổi' },
        { label: 'Số mentor đồng hành', value: '25' },
        { label: 'Tỉ lệ hoàn thành', value: '89%' }
      ],
      verification: {
        required: true,
        message: 'Xác minh thông tin thành viên và đơn vị trường học trước khi check-in chung kết.',
        cta: 'Gửi minh chứng'
      },
      host: 'Sở Giáo Dục TP.HCM & Phòng Thí Nghiệm Dữ Liệu',
      prizePool: '170.000.000₫',
      startDate: '2025-06-01',
      closeDate: '2025-07-26',
      mergerDate: '2025-07-20'
    },
    dataResources: {
      datasetDescription: 'Gồm dữ liệu hành vi học tập giả lập (CSV), bộ câu hỏi chuẩn hóa và API mô phỏng trường học.',
      datasetFiles: [
        { name: 'student_progress.csv', description: 'Dữ liệu tiến độ học tập của 5.000 học sinh.' },
        { name: 'content_bank.csv', description: 'Ngân hàng nội dung học tập phân loại theo cấp độ.' },
        { name: 'engagement_logs.csv', description: 'Nhật ký tương tác để huấn luyện mô hình gợi ý.' }
      ],
      dataFields: [
        { name: 'student_id', description: 'Định danh học sinh' },
        { name: 'topic_mastery', description: 'Điểm thành thạo theo từng chủ đề' },
        { name: 'content_difficulty', description: 'Mức độ khó của nội dung (1-5)' }
      ],
      downloadCommand: 'curl -L https://static.datalab.dev/lpt-2025-datasets.tar.gz -o datasets.tar.gz'
    },
    rulesContent: {
      participationRules: [
        'Mỗi đội tối đa 4 thành viên, có cố vấn giáo viên.',
        'Đội phải nộp cam kết sử dụng dữ liệu học sinh mẫu, không chứa thông tin cá nhân thật.',
        'Bản quyền sản phẩm thuộc về đội thi, nhưng ban tổ chức có quyền truyền thông kết quả.'
      ],
      ethics: [
        'Không thu thập dữ liệu học sinh ngoài phạm vi cho phép.',
        'Không dùng AI sinh nội dung gây hiểu nhầm hoặc vi phạm bản quyền.',
        'Minh bạch mã nguồn và quy trình đánh giá.'
      ],
      commitments: [
        { title: 'Chia sẻ tri thức', description: 'Top 5 đội chia sẻ workshop về phương pháp xây dựng sản phẩm.' }
      ]
    },
    leaderboard: [
      { displayName: 'leolee', avatarUrl: 'https://i.pravatar.cc/100?img=32', rank: 1 },
      { displayName: 'happyland', avatarUrl: 'https://i.pravatar.cc/100?img=12', rank: 2 },
      { displayName: 'binminh01', avatarUrl: 'https://i.pravatar.cc/100?img=45', rank: 3 }
    ],
    notebooks: [
      {
        id: 'tfdf',
        detail: NOTEBOOK_DETAILS.tfdf,
        input: {
          summary: NOTEBOOK_INPUT_SUMMARY,
          files: NOTEBOOK_INPUT_FILES,
          datasets: NOTEBOOK_INPUT_DATASETS,
          preview: NOTEBOOK_INPUT_PREVIEW
        },
        output: NOTEBOOK_OUTPUTS.tfdf,
        logs: NOTEBOOK_LOGS.tfdf,
        comments: NOTEBOOK_COMMENTS.tfdf ?? null
      },
      {
        id: 'torch',
        detail: NOTEBOOK_DETAILS.torch,
        input: {
          summary: NOTEBOOK_INPUT_SUMMARY,
          files: NOTEBOOK_INPUT_FILES,
          datasets: NOTEBOOK_INPUT_DATASETS,
          preview: NOTEBOOK_INPUT_PREVIEW
        },
        output: NOTEBOOK_OUTPUTS.torch ?? null,
        logs: NOTEBOOK_LOGS.torch ?? null,
        comments: NOTEBOOK_COMMENTS.torch ?? null
      },
      {
        id: 'decision-trees',
        detail: NOTEBOOK_DETAILS['decision-trees'],
        input: {
          summary: NOTEBOOK_INPUT_SUMMARY,
          files: NOTEBOOK_INPUT_FILES,
          datasets: NOTEBOOK_INPUT_DATASETS,
          preview: NOTEBOOK_INPUT_PREVIEW
        },
        output: null,
        logs: null,
        comments: null
      },
      {
        id: 'top80',
        detail: NOTEBOOK_DETAILS.top80,
        input: {
          summary: NOTEBOOK_INPUT_SUMMARY,
          files: NOTEBOOK_INPUT_FILES,
          datasets: NOTEBOOK_INPUT_DATASETS,
          preview: NOTEBOOK_INPUT_PREVIEW
        },
        output: null,
        logs: null,
        comments: null
      }
    ]
  },
  {
    id: 'duong-dua-2025-vong-bu-pha',
    name: 'ĐƯỜNG ĐUA LẬP TRÌNH 2024-2025 - Vòng Bứt Phá',
    description:
      'Top 200 đội tranh tài bứt phá với các bài toán thuật toán nâng cao và giải pháp ứng dụng trên dữ liệu mở của thành phố.',
    organizer: 'Phòng Thí Nghiệm Dữ Liệu',
    phase: 'Vòng 2 - Bứt phá',
    bannerImage: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1200&q=80',
    logo: 'https://images.unsplash.com/photo-1523475472560-d2df97ec485c?auto=format&fit=crop&w=96&q=80',
    tags: ['C++', 'Python', 'Java'],
    participantsCount: 342,
    startDate: '2025-02-01',
    endDate: '2025-04-13',
    status: ChallengeStatus.ENDED,
    isFeatured: false,
    overviewContent: {
      tagline: 'Đường đua bứt phá - tối ưu giải pháp dữ liệu đô thị',
      summary:
        'Các đội được cung cấp bộ dữ liệu giao thông, môi trường và dân cư để xây dựng dashboard dự báo và đề xuất tối ưu vận hành.',
      overviewParagraphs: [
        'Bài toán chính: dự đoán lưu lượng giao thông theo giờ và đề xuất phân luồng thông minh dựa trên dữ liệu cảm biến.',
        'Các đội cần kết hợp mô hình học máy với trực quan hoá để hội đồng có thể ra quyết định nhanh.'
      ],
      timeline: [
        {
          title: 'Khởi động',
          date: '2024-11-20',
          status: 'completed',
          description: 'Công bố đề thi sơ loại, mở cổng nhận dữ liệu đô thị.'
        },
        {
          title: 'Checkpoint kỹ thuật',
          date: '2025-03-10',
          status: 'completed',
          description: 'Review tiến độ mô hình và chất lượng báo cáo giữa kỳ.'
        },
        {
          title: 'Pitching day',
          date: '2025-04-12',
          status: 'completed',
          description: 'Demo và pitching trước hội đồng Sở GTVT.'
        }
      ],
      metrics: [
        { label: 'Đội vào vòng 2', value: '200' },
        { label: 'Giờ dữ liệu cảm biến', value: '18.000' },
        { label: 'Thành viên tham gia', value: '620' },
        { label: 'Tỉ lệ hoàn thành', value: '82%' }
      ],
      verification: {
        required: true,
        message: 'Xác minh lý lịch và ký cam kết bảo mật dữ liệu đô thị.',
        cta: 'Hoàn tất NDA'
      },
      startDate: '2025-02-01',
      closeDate: '2025-04-13',
      mergerDate: '2025-04-05'
    },
    dataResources: {
      datasetDescription:
        'Bộ dữ liệu gồm traffic_flow.csv, environment_index.csv và bộ mô phỏng sự kiện đặc biệt do thành phố cung cấp.',
      metadata: [
        { label: 'Nguồn', value: 'Sở GTVT TP.HCM' },
        { label: 'Cập nhật', value: 'Theo giờ' }
      ]
    },
    leaderboard: [
      { displayName: 'leolee', avatarUrl: 'https://i.pravatar.cc/100?img=14', rank: 1 },
      { displayName: 'happyland', avatarUrl: 'https://i.pravatar.cc/100?img=27', rank: 2 },
      { displayName: 'binminh01', avatarUrl: 'https://i.pravatar.cc/100?img=43', rank: 3 }
    ]
  },
  {
    id: 'private-ml-sprint',
    name: 'PRIVATE - AI LAB SPRINT 2025',
    description:
      'Sprint nội bộ 14 ngày của AI Lab tập trung vào việc triển khai mô hình thị giác cho sản phẩm nhận diện lỗi dây chuyền.',
    organizer: 'AI Lab',
    phase: 'Sprint mùa xuân 2025',
    bannerImage: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1200&q=80',
    logo: 'https://images.unsplash.com/photo-1581091870622-3401b4f9c71b?auto=format&fit=crop&w=96&q=80',
    tags: ['Private', 'Machine Learning', 'Vision'],
    participantsCount: 24,
    startDate: '2025-04-20',
    endDate: '2025-05-18',
    status: ChallengeStatus.ONGOING,
    isFeatured: false,
    overviewContent: {
      tagline: '14 ngày tối ưu pipeline nhận diện lỗi linh kiện',
      summary:
        'Ba squad liên chức năng phối hợp xây dựng hệ thống phát hiện lỗi bề mặt PCB với yêu cầu độ chính xác 97% và tốc độ inference < 60ms.',
      overviewParagraphs: [
        'Sprint chia thành các mốc: chuẩn hoá annotation, huấn luyện mô hình, tối ưu triển khai và bàn giao cho đội sản phẩm.',
        'Mỗi ngày có checkpoint ngắn và báo cáo burn-down chart để đảm bảo tiến độ.'
      ],
      evaluationCriteria: [
        {
          title: 'Độ chính xác mô hình',
          weight: '50%',
          description: 'mAP@0.5, recall cho lớp lỗi hiếm và khả năng phát hiện trong điều kiện ánh sáng khác nhau.'
        },
        {
          title: 'Khả năng triển khai',
          weight: '30%',
          description: 'Thời gian inference, dung lượng model và compatibility với NVIDIA Jetson.'
        },
        {
          title: 'Tài liệu & vận hành',
          weight: '20%',
          description: 'Hướng dẫn bàn giao, checklist kiểm thử và kịch bản fallback.'
        }
      ],
      timeline: [
        {
          title: 'Kickoff sprint',
          date: '2025-04-20',
          status: 'completed',
          description: 'Chốt OKR sprint, phân chia squad và xác định tiêu chí hoàn thành.'
        },
        {
          title: 'Mốc mô hình v1',
          date: '2025-04-27',
          status: 'completed',
          description: 'Hoàn thành baseline YOLOv8, xây dựng pipeline huấn luyện tự động.'
        },
        {
          title: 'Đánh giá hiện trường',
          date: '2025-05-12',
          status: 'active',
          description: 'Deploy bản candidate tại xưởng thử nghiệm, thu thập log để tối ưu vòng cuối.'
        }
      ],
      metrics: [
        { label: 'Ảnh gán nhãn', value: '18.400' },
        { label: 'Loại lỗi', value: '9 lớp' },
        { label: 'Độ chính xác hiện tại', value: '95.6%' },
        { label: 'Tốc độ inference', value: '74 ms/frame' }
      ],
      verification: {
        required: true,
        message: 'Chỉ thành viên AI Lab có quyền truy cập kho dữ liệu.',
        cta: 'Yêu cầu quyền'
      },
      host: 'AI Lab - Internal',
      prizePool: 'Nội bộ theo OKR',
      startDate: '2025-04-20',
      closeDate: '2025-05-18',
      mergerDate: '2025-05-16'
    },
    dataResources: {
      datasetDescription:
        'Dataset nội bộ gồm ảnh camera công nghiệp độ phân giải 4K, chia thành train/val/test với phân bố lỗi chênh lệch.',
      datasetFiles: [
        { name: 'train-tiles.zip', description: 'Ảnh lát gói theo dây chuyền sản xuất (~15GB).' },
        { name: 'val-tiles.zip', description: 'Ảnh validate cân bằng từng lớp lỗi.' },
        { name: 'gt_annotations.json', description: 'Annotation polygon và phân loại lỗi.' }
      ],
      downloadCommand: 'aws s3 sync s3://ai-lab-private/ml-sprint-2025 ./datasets --profile ai-lab'
    },
    rulesContent: {
      summary: 'Tuân thủ NDA nội bộ và quy trình xử lý dữ liệu nhạy cảm.',
      participationRules: [
        'Không đưa dữ liệu nội bộ ra khỏi mạng nội bộ.',
        'Source code phải nằm trên GitLab của công ty.',
        'Log inference cần được ghi nhận để phục vụ truy vết.'
      ]
    },
    leaderboard: [
      { displayName: 'lananh.ai', avatarUrl: 'https://i.pravatar.cc/100?img=70', rank: 1 },
      { displayName: 'huyennn.lab', avatarUrl: 'https://i.pravatar.cc/100?img=72', rank: 2 },
      { displayName: 'ngocle.ai', avatarUrl: 'https://i.pravatar.cc/100?img=74', rank: 3 }
    ],
    notebooks: [
      {
        id: 'vision-baseline',
        detail: NOTEBOOK_DETAILS['vision-baseline'],
        input: {
          summary: {
            dataset: 'PCB Defect Detection Dataset',
            totalSize: '45.8 GB'
          },
          files: [
            { name: 'pcb_train_manifest.json', size: '1.2 MB', type: 'text', isActive: true },
            { name: 'pcb_annotations.csv', size: '4.3 MB', type: 'csv' },
            { name: 'class_mapping.csv', size: '6 KB', type: 'csv' }
          ],
          datasets: [
            {
              name: 'train-tiles.zip',
              description: 'Ảnh train đã lát gạch 1024x1024 kèm label defect/no-defect.',
              size: '36.5 GB'
            },
            {
              name: 'val-tiles.zip',
              description: 'Ảnh validation cân bằng từng lớp lỗi.',
              size: '7.1 GB'
            }
          ],
          preview: 'DefectClass,Description\nscratch,Tách lớp bề mặt\nmissing_component,Thiếu linh kiện\nmisalignment,Lệch chân hàn'
        },
        output: {
          description: 'Model checkpoint và báo cáo metrics cho sprint vòng 2.',
          command: 'aws s3 cp s3://ai-lab-private/ml-sprint-2025/outputs/vision-baseline ./outputs --recursive',
          destinationHint: 'Yêu cầu quyền IAM ai-lab để tải về.',
          lastUpdated: 'Xuất lần cuối: 1 ngày trước',
          totalSize: '212 MB',
          files: [
            {
              name: 'yolov8m-pcb.pt',
              size: '209 MB',
              type: 'zip',
              description: 'Checkpoint cuối cùng với mAP 0.956.',
              updatedAt: '12 giờ trước'
            },
            {
              name: 'metrics.json',
              size: '36 KB',
              type: 'txt',
              description: 'Chi tiết precision/recall theo lớp.',
              updatedAt: '12 giờ trước'
            }
          ]
        },
        logs: {
          status: 'success',
          statusMessage: 'Training finished - best mAP 0.956',
          runtime: '01:11:35',
          accelerator: 'NVIDIA A100',
          environment: {
            name: 'Internal Kubeflow · PyTorch 2.2',
            linkLabel: 'Xem job',
            linkUrl: 'https://kubeflow.ai-lab/jobs/vision-baseline'
          },
          outputSize: '1.2 GB',
          entries: [
            { time: '00:05', step: 1, message: 'Mounting S3 dataset shards…' },
            { time: '07:42', step: 58, message: 'Epoch 10/80: mAP 0.912 (best so far)' },
            { time: '61:27', step: 456, message: 'Exporting best weights to /mnt/output' }
          ]
        },
        comments: {
          total: 3,
          appreciationTotal: 1,
          comments: [
            {
              id: 'huyennn.lab',
              author: { name: 'Huyền Lab', avatarUrl: 'https://i.pravatar.cc/120?img=72' },
              postedAgo: 'Đăng 20 giờ trước',
              version: 'v4',
              content: 'Baseline ngon, suggest thử batch size 16 xem tốc độ inference cải thiện không.',
              likes: 2
            }
          ]
        }
      },
      {
        id: 'deployment-playbook',
        detail: NOTEBOOK_DETAILS['deployment-playbook'],
        input: {
          summary: {
            dataset: 'PCB Vision Deployment Artifacts',
            totalSize: '3.6 GB'
          },
          files: [
            { name: 'docker/Dockerfile', size: '4.1 KB', type: 'text', isActive: true },
            { name: 'monitoring/prometheus.yaml', size: '2.5 KB', type: 'text' }
          ],
          datasets: [
            {
              name: 'onnx-runtime-bundle.tar.gz',
              description: 'Bundle TensorRT + runtime libs cho Jetson Xavier NX.',
              size: '3.6 GB'
            }
          ],
          preview: 'FROM nvcr.io/nvidia/l4t-base:r35.3.1\nRUN apt-get update && apt-get install -y python3-pip\nCOPY . /app'
        },
        output: null,
        logs: null,
        comments: {
          total: 2,
          appreciationTotal: 0,
          comments: [
            {
              id: 'ai-ops-team',
              author: { name: 'AI Ops Team' },
              postedAgo: 'Đăng 5 giờ trước',
              version: 'v2',
              content: 'Đã sync vào runbook, cần bổ sung phần auto-scaling metrics.',
              likes: 1
            }
          ]
        }
      }
    ]
    ,
    code: {
      description: 'Notebook sprint nội bộ AI Lab: quản lý baseline thị giác máy tính và playbook triển khai.'
    },
    models: {
      description: 'Thư viện mô hình nội bộ đã kiểm thử cho sprint {challengeName}.',
      models: [
        {
          id: 'yolov8m-production',
          name: 'YOLOv8m Production',
          owner: 'Vision Squad',
          framework: 'Ultralytics',
          updatedAt: 'Updated 6 hours ago',
          usage: '42 runs',
          visibility: ['all', 'shared'],
          avatarUrl: 'https://i.pravatar.cc/120?img=52',
          pinned: true
        },
        {
          id: 'tabnet-drift-monitor',
          name: 'TabNet Drift Monitor',
          owner: 'AI Ops Team',
          framework: 'PyTorch Lightning',
          updatedAt: 'Updated 1 day ago',
          usage: '18 runs',
          visibility: ['all', 'yours'],
          avatarUrl: 'https://i.pravatar.cc/120?img=58'
        },
        {
          id: 'ensemble-v3',
          name: 'Ensemble V3 - Vision + Tabular',
          owner: 'Lan Anh',
          framework: 'Hybrid',
          updatedAt: 'Updated 3 hours ago',
          usage: '11 runs',
          visibility: 'all',
          avatarUrl: 'https://i.pravatar.cc/120?img=70'
        }
      ]
    }
  },
  {
    id: 'private-security-hackathon',
    name: 'PRIVATE - SECURITY HACKATHON 2024',
    description:
      'Hackathon nội bộ tập trung vào mô phỏng tấn công và phòng thủ hệ thống, phát hiện lỗ hổng trong kiến trúc microservice.',
    organizer: 'Security Guild',
    phase: 'Hackathon quý 4',
    bannerImage: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80',
    logo: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=96&q=80',
    tags: ['Private', 'Security', 'DevSecOps'],
    participantsCount: 48,
    startDate: '2024-11-01',
    endDate: '2024-12-12',
    status: ChallengeStatus.UPCOMING,
    isFeatured: false,
    overviewContent: {
      tagline: '48 giờ Red Team vs Blue Team trên kiến trúc microservice',
      summary:
        'Các đội chia thành Red/Blue Team để mô phỏng tấn công chuỗi cung ứng, kiểm thử bảo mật và lập kế hoạch ứng cứu sự cố.',
      timeline: [
        {
          title: 'Chuẩn bị hạ tầng',
          date: '2024-11-15',
          status: 'upcoming',
          description: 'Cài đặt môi trường lab, phát hành tài liệu game day.'
        },
        {
          title: 'Ngày thi',
          date: '2024-12-10',
          status: 'upcoming',
          description: 'Red Team tiến hành khai thác, Blue Team giám sát và phản ứng.'
        },
        {
          title: 'Retrospective',
          date: '2024-12-12',
          status: 'upcoming',
          description: 'Tổng kết kịch bản, cập nhật runbook phòng thủ.'
        }
      ],
      metrics: [
        { label: 'Dịch vụ mô phỏng', value: '28' },
        { label: 'LOG/giờ', value: '5 triệu sự kiện' },
        { label: 'Thành viên', value: '48' },
        { label: 'Thời lượng', value: '48 giờ' }
      ],
      verification: {
        required: true,
        message: 'Cần xác minh quyền truy cập SOC và ký cam kết bảo mật.',
        cta: 'Đăng ký tham gia'
      },
      startDate: '2024-11-01',
      closeDate: '2024-12-12',
      mergerDate: '2024-12-09'
    },
    dataResources: {
      datasetDescription:
        'Bao gồm log mạng, log ứng dụng và dataset sự kiện giả lập phục vụ phân tích bất thường.'
    },
    rulesContent: {
      participationRules: [
        'Không tấn công ngoài phạm vi sandbox.',
        'Báo cáo mọi phát hiện zero-day ngay cho Ban tổ chức.',
        'Tuân thủ chính sách xử lý dữ liệu nhạy cảm.'
      ],
      ethics: [
        'Không tiết lộ thông tin lỗ hổng ra bên ngoài.',
        'Tuân thủ luật pháp và chính sách CNTT nội bộ.'
      ]
    },
    leaderboard: [
      { displayName: 'redteam.alpha', avatarUrl: 'https://i.pravatar.cc/100?img=77', rank: 1 },
      { displayName: 'bluecore', avatarUrl: 'https://i.pravatar.cc/100?img=78', rank: 2 },
      { displayName: 'cyberfox', avatarUrl: 'https://i.pravatar.cc/100?img=79', rank: 3 }
    ]
  },
  {
    id: 'duong-dua-2025-vong-chay-da',
    name: 'ĐƯỜNG ĐUA LẬP TRÌNH 2024-2025 - Vòng Chạy Đà',
    description:
      'Vòng mở màn của chuỗi đường đua lập trình, tập trung vào kỹ năng thuật toán cơ bản, SQL và visualisation.',
    organizer: 'Phòng Thí Nghiệm Dữ Liệu',
    phase: 'Vòng 1 - Khởi động',
    bannerImage: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1200&q=80',
    logo: 'https://images.unsplash.com/photo-1516116216624-53e697fedbea?auto=format&fit=crop&w=96&q=80',
    tags: ['Python', 'Java', 'C++'],
    participantsCount: 1170,
    startDate: '2024-11-01',
    endDate: '2025-02-23',
    status: ChallengeStatus.ENDED,
    isFeatured: false,
    overviewContent: {
      tagline: 'Khởi động đường đua - củng cố nền tảng thuật toán & dữ liệu',
      summary:
        'Vòng chạy đà kéo dài 10 tuần giúp đội thi làm quen với format cuộc thi, từ bài toán warm-up đến miniproject phân tích dữ liệu.',
      overviewParagraphs: [
        'Mỗi tuần phát hành 2 bài thuật toán và 1 thử thách phân tích dữ liệu nhỏ.',
        'Các đội tích điểm liên tục để tích luỹ lợi thế trước khi bước vào vòng bứt phá.'
      ],
      timeline: [
        {
          title: 'Tuần 1 - Thuật toán cơ bản',
          date: '2024-11-01',
          status: 'completed',
          description: 'Các bài toán về cấu trúc dữ liệu cơ bản, tối ưu hoá O(n log n).'
        },
        {
          title: 'Tuần 5 - SQL nâng cao',
          date: '2024-12-05',
          status: 'completed',
          description: 'Xử lý dữ liệu lớn, window function và tối ưu truy vấn.'
        },
        {
          title: 'Tuần 10 - Demo cuối',
          date: '2025-02-20',
          status: 'completed',
          description: 'Trình bày miniproject phân tích dữ liệu doanh thu bán lẻ.'
        }
      ],
      metrics: [
        { label: 'Số thử thách', value: '28 bài' },
        { label: 'Bài nộp', value: '10.580' },
        { label: 'Luyện tập trung bình', value: '6 giờ/tuần' },
        { label: 'Đội vào vòng 2', value: '220' }
      ],
      verification: {
        required: true,
        message: 'Xác nhận thông tin đội trước khi chuyển sang vòng bứt phá.',
        cta: 'Xác nhận đội hình'
      },
      startDate: '2024-11-01',
      closeDate: '2025-02-23',
      mergerDate: '2025-02-18'
    },
    leaderboard: [
      { displayName: 'thegodbridgexd', avatarUrl: 'https://i.pravatar.cc/100?img=18', rank: 1 },
      { displayName: 'kn75*****@gmail.com', avatarUrl: 'https://i.pravatar.cc/100?img=9', rank: 2 },
      { displayName: 'stephit', avatarUrl: 'https://i.pravatar.cc/100?img=21', rank: 3 }
    ]
  },
  {
    id: 'codewar-week-4',
    name: 'CODEWAR MID SCHOOL EDITION - Tuần 4',
    description: 'Bảng đấu tuần #4 CODEWAR dành cho học sinh THCS với chủ đề “Game logic & Simulation”.',
    organizer: 'Phòng Thí Nghiệm Dữ Liệu',
    phase: 'Tuần 4',
    bannerImage: 'https://images.unsplash.com/photo-1587620931276-d97f4253cdee?auto=format&fit=crop&w=1200&q=80',
    logo: 'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=96&q=80',
    tags: ['Python', 'Algorithm', 'Game'],
    participantsCount: 222,
    startDate: '2024-03-10',
    endDate: '2024-04-14',
    status: ChallengeStatus.ENDED,
    isFeatured: false,
    overviewContent: {
      tagline: 'Tuần 4 - Mô phỏng game và chiến thuật năng lượng',
      summary:
        'Các đội giải bài toán mô phỏng trò chơi thu thập năng lượng, với yêu cầu viết thuật toán heuristic và tối ưu chiến lược.',
      timeline: [
        {
          title: 'Release đề',
          date: '2024-03-10',
          status: 'completed',
          description: 'Phát hành sandbox Python và bộ kiểm thử.'
        },
        {
          title: 'Coaching livestream',
          date: '2024-03-13',
          status: 'completed',
          description: 'Chia sẻ chiến thuật xây dựng bot và tối ưu turn.'
        },
        {
          title: 'Đóng bảng',
          date: '2024-04-14',
          status: 'completed',
          description: 'Lock leaderboard, xác minh code.'
        }
      ],
      metrics: [
        { label: 'Bot nộp', value: '650' },
        { label: 'Lượt mô phỏng', value: '18.200' },
        { label: 'Số giờ stream', value: '6h' },
        { label: 'Đội có điểm', value: '192' }
      ],
      verification: {
        required: true,
        message: 'Gửi mã nguồn bot để ban tổ chức kiểm tra trước khi công bố giải.',
        cta: 'Nộp mã nguồn'
      }
    },
    leaderboard: [
      { displayName: 'binminh01', avatarUrl: 'https://i.pravatar.cc/100?img=36', rank: 1 },
      { displayName: 'tranduytanqnu', avatarUrl: 'https://i.pravatar.cc/100?img=39', rank: 2 },
      { displayName: 'trieuvicoding', avatarUrl: 'https://i.pravatar.cc/100?img=5', rank: 3 }
    ]
  },
  {
    id: 'codewar-week-3',
    name: 'CODEWAR MID SCHOOL EDITION - Tuần 3',
    description: 'Bảng đấu tuần #3 CODEWAR với chủ đề AI & lập trình Python.',
    organizer: 'Phòng Thí Nghiệm Dữ Liệu',
    phase: 'Tuần 3',
    bannerImage: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1200&q=80',
    logo: 'https://images.unsplash.com/photo-1545239351-1141bd82e8a6?auto=format&fit=crop&w=96&q=80',
    tags: ['Python', 'JavaScript', 'AI'],
    participantsCount: 219,
    startDate: '2024-02-15',
    endDate: '2024-04-07',
    status: ChallengeStatus.ENDED,
    isFeatured: false,
    overviewContent: {
      tagline: 'Tuần 3 - AI cơ bản và tư duy lập trình',
      summary:
        'Bài toán chính: xây dựng bộ phân loại cảm xúc văn bản tiếng Việt bằng các kỹ thuật học máy nền tảng.',
      timeline: [
        {
          title: 'Tập huấn trực tuyến',
          date: '2024-02-18',
          status: 'completed',
          description: 'Giới thiệu NLP cơ bản và notebook baseline.'
        },
        {
          title: 'Checkpoint mô hình',
          date: '2024-03-15',
          status: 'completed',
          description: 'Ban tổ chức review submit và góp ý cải thiện.'
        },
        {
          title: 'Demo & Q&A',
          date: '2024-04-05',
          status: 'completed',
          description: 'Các đội trình bày pipeline và cách tránh overfit.'
        }
      ],
      metrics: [
        { label: 'Mẫu huấn luyện', value: '12.000 câu' },
        { label: 'Độ chính xác top', value: '88.5%' },
        { label: 'Notebook chia sẻ', value: '34' },
        { label: 'Đội đạt chuẩn', value: '180' }
      ],
      verification: {
        required: false,
        message: '',
        cta: ''
      }
    },
    leaderboard: [
      { displayName: 'tintin.1102', avatarUrl: 'https://i.pravatar.cc/100?img=7', rank: 1 },
      { displayName: 'phanquocbinh', avatarUrl: 'https://i.pravatar.cc/100?img=56', rank: 2 },
      { displayName: 'minhchau1101', avatarUrl: 'https://i.pravatar.cc/100?img=60', rank: 3 }
    ]
  },
  {
    id: 'sasuke-codewar-67',
    name: 'SASUKE CODEWAR #67',
    description: 'Thử thách lập trình hàng tuần dành cho cộng đồng CODEWAR, tập trung vào giải thuật tối ưu.',
    organizer: 'Phòng Thí Nghiệm Dữ Liệu',
    phase: 'Tuần 67',
    bannerImage: 'https://images.unsplash.com/photo-1517430816045-df4b7de11d1d?auto=format&fit=crop&w=1200&q=80',
    logo: 'https://images.unsplash.com/photo-1534308143481-c55f00be8bd7?auto=format&fit=crop&w=96&q=80',
    tags: ['Sasuke', 'Java', 'Python'],
    participantsCount: 132,
    startDate: '2021-09-20',
    endDate: '2021-10-25',
    status: ChallengeStatus.ENDED,
    isFeatured: false,
    overviewContent: {
      tagline: 'Sasuke #67 - Nâng cao kỹ năng thuật toán tối ưu',
      summary:
        'Các bài toán xoay quanh chủ đề dynamic programming, đồ thị trọng số lớn và tối ưu hoá truy vấn online.',
      timeline: [
        {
          title: 'Release bài toán',
          date: '2021-09-20',
          status: 'completed',
          description: '4 bài toán chính, 1 bonus với dataset ẩn.'
        },
        {
          title: 'Editorial live',
          date: '2021-10-01',
          status: 'completed',
          description: 'Phân tích lời giải chuẩn và kỹ thuật tối ưu.'
        },
        {
          title: 'Kết thúc mùa',
          date: '2021-10-25',
          status: 'completed',
          description: 'Trao badge Sasuke và công bố leaderboard cuối.'
        }
      ],
      metrics: [
        { label: 'Bài toán', value: '5' },
        { label: 'Giải pháp hợp lệ', value: '312' },
        { label: 'Người đạt full score', value: '18' },
        { label: 'Thời gian trung bình', value: '2h 45m' }
      ],
      verification: {
        required: false,
        message: '',
        cta: ''
      }
    },
    leaderboard: [
      { displayName: 'qing', avatarUrl: 'https://i.pravatar.cc/100?img=50', rank: 1 },
      { displayName: 'minhtan143', avatarUrl: 'https://i.pravatar.cc/100?img=57', rank: 2 },
      { displayName: 'the_closez1', avatarUrl: 'https://i.pravatar.cc/100?img=22', rank: 3 }
    ]
  },
  {
    id: 'code-challenger-july-2021',
    name: 'CODE CHALLENGER JULY 2021',
    description:
      'Cuộc thi lập trình tháng 7/2021 với chủ đề xây dựng hệ thống đề xuất sản phẩm cho ngành bán lẻ.',
    organizer: 'Phòng Thí Nghiệm Dữ Liệu',
    phase: 'Tháng 7/2021',
    bannerImage: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1200&q=80',
    logo: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=96&q=80',
    tags: ['Challenger', 'Code', 'C#', 'C++', 'Java', 'Python'],
    participantsCount: 856,
    startDate: '2021-07-01',
    endDate: '2021-07-30',
    status: ChallengeStatus.ENDED,
    isFeatured: false,
    overviewContent: {
      tagline: 'Xây dựng hệ thống gợi ý sản phẩm cho chuỗi bán lẻ toàn quốc',
      summary:
        'Mỗi đội phát triển pipeline ETL, mô hình gợi ý và dashboard KPI nhằm tăng doanh thu giỏ hàng chéo.',
      overviewParagraphs: [
        'Bộ dữ liệu chứa giao dịch 6 tháng của 1,2 triệu khách hàng từ 120 cửa hàng.',
        'Yêu cầu xây dựng hai mô-đun: dự đoán sản phẩm mua kèm và cá nhân hoá voucher.'
      ],
      evaluationCriteria: [
        {
          title: 'Chỉ số mô hình',
          weight: '55%',
          description: 'MAP@10, precision mẫu push notification và uplift doanh thu giả lập.'
        },
        {
          title: 'Giải pháp vận hành',
          weight: '25%',
          description: 'Thiết kế pipeline ETL, batch vs realtime và kế hoạch giám sát.'
        },
        {
          title: 'Business Impact',
          weight: '20%',
          description: 'Mức độ phù hợp KPI, kế hoạch triển khai thực tế và tính minh bạch.'
        }
      ],
      timeline: [
        {
          title: 'Khởi động',
          date: '2021-07-01',
          status: 'completed',
          description: 'Phát hành dataset, baseline và hướng dẫn business.'
        },
        {
          title: 'Submit giữa kỳ',
          date: '2021-07-15',
          status: 'completed',
          description: 'Ban tổ chức góp ý mô hình và chiến lược thử nghiệm.'
        },
        {
          title: 'Demo day',
          date: '2021-07-30',
          status: 'completed',
          description: 'Trình bày giải pháp với ban lãnh đạo chuỗi bán lẻ.'
        }
      ],
      metrics: [
        { label: 'Khách hàng', value: '1.200.000' },
        { label: 'Đơn hàng', value: '15 triệu' },
        { label: 'Thành viên', value: '856' },
        { label: 'Voucher test', value: '45 mẫu' }
      ],
      verification: {
        required: true,
        message: 'Cần ký thỏa thuận xử lý dữ liệu khách hàng giả lập.',
        cta: 'Ký thỏa thuận'
      },
      prizePool: '300.000.000₫'
    },
    dataResources: {
      datasetDescription: 'Bao gồm giao dịch POS, dữ liệu khách hàng CRM và bảng sản phẩm.',
      datasetFiles: [
        { name: 'transactions.parquet', description: 'Giao dịch từng sản phẩm (Parquet).' },
        { name: 'customers.csv', description: 'Thông tin khách hàng giả lập.' },
        { name: 'products.csv', description: 'Danh mục sản phẩm chuẩn hoá.' }
      ],
      downloadCommand: 'kaggle competitions download -c code-challenger-july-2021'
    },
    leaderboard: [
      { displayName: 'thanh.truon*****', avatarUrl: 'https://i.pravatar.cc/100?img=41', rank: 1 },
      { displayName: 'hoaian******@gmail.com', avatarUrl: 'https://i.pravatar.cc/100?img=64', rank: 2 },
      { displayName: 'khanhhung1508', avatarUrl: 'https://i.pravatar.cc/100?img=68', rank: 3 }
    ]
  }
]

export const seedChallenges = async (): Promise<void> => {
  await AppDataSource.transaction(async (manager) => {
    const challengeRepository = manager.getRepository(Challenge)
    const leaderboardRepository = manager.getRepository(ChallengeLeaderboardEntry)
    const notebookRepository = manager.getRepository(ChallengeNotebook)
    const overviewRepository = manager.getRepository(ChallengeOverview)
    const dataRepository = manager.getRepository(ChallengeData)
    const codeRepository = manager.getRepository(ChallengeCodeMeta)
    const modelRepository = manager.getRepository(ChallengeModelMeta)

    for (const seed of challenges) {
      const {
        overviewContent,
        dataResources,
        rulesContent,
        leaderboard = [],
        notebooks = [],
        code = {},
        models = {},
        ...challengeProps
      } = seed

      const fullOverview = withOverviewDefaults(overviewContent)
      const fullDataResources = withDataResourcesDefaults(dataResources)
      const fullCode = withCodeDefaults(code)
      const fullModels = withModelsDefaults(models)

      await challengeRepository.save(
        challengeRepository.create({
          ...challengeProps,
          overviewContent: fullOverview,
          dataResources: fullDataResources,
          rulesContent: withRulesDefaults(rulesContent)
        })
      )

      await leaderboardRepository.delete({ challengeId: seed.id })

      if (leaderboard.length > 0) {
        const entries = leaderboard.map((entry) =>
          leaderboardRepository.create({ ...entry, challengeId: seed.id })
        )
        await leaderboardRepository.save(entries)
      }

      await overviewRepository.delete({ challengeId: seed.id })
      await overviewRepository.save(
        overviewRepository.create({
          challengeId: seed.id,
          tagline: fullOverview.tagline,
          summary: fullOverview.summary,
          overviewParagraphs: fullOverview.overviewParagraphs,
          descriptionParagraphs: fullOverview.descriptionParagraphs,
          evaluationCriteria: fullOverview.evaluationCriteria,
          timeline: fullOverview.timeline,
          codeRequirements: fullOverview.codeRequirements,
          awards: fullOverview.awards,
          metrics: fullOverview.metrics,
          verification: fullOverview.verification,
          host: fullOverview.host,
          prizePool: fullOverview.prizePool,
          startDate: fullOverview.startDate,
          closeDate: fullOverview.closeDate,
          mergerDate: fullOverview.mergerDate
        })
      )

      await dataRepository.delete({ challengeId: seed.id })
      await dataRepository.save(
        dataRepository.create({
          challengeId: seed.id,
          datasetDescription: fullDataResources.datasetDescription,
          datasetFiles: fullDataResources.datasetFiles ?? [],
          dataFields: fullDataResources.dataFields ?? [],
          dataExplorerFiles: fullDataResources.dataExplorerFiles ?? [],
          summary: fullDataResources.summary ?? [],
          metadata: fullDataResources.metadata ?? [],
          downloadCommand: fullDataResources.downloadCommand ?? null,
          banner: fullDataResources.banner ?? null,
          actions: fullDataResources.actions ?? null
        })
      )

      await notebookRepository.delete({ challengeId: seed.id })

      if (notebooks.length > 0) {
        const notebookEntities = notebooks.map((notebook) =>
          notebookRepository.create({
            id: notebook.id,
            challengeId: seed.id,
            detail: notebook.detail,
            inputSummary: notebook.input?.summary ?? null,
            inputFiles: notebook.input?.files ?? null,
            inputDatasets: notebook.input?.datasets ?? null,
            inputPreview: notebook.input?.preview ?? null,
            outputData: notebook.output ?? null,
            logsData: notebook.logs ?? null,
            commentsData: notebook.comments ?? null
          })
        )

        await notebookRepository.save(notebookEntities)
      }

      await codeRepository.delete({ challengeId: seed.id })
      await codeRepository.save(
        codeRepository.create({
          challengeId: seed.id,
          description: fullCode.description,
          tabs: fullCode.tabs,
          actions: fullCode.actions,
          primaryButtons: fullCode.primaryButtons,
          modalTitle: fullCode.modalTitle,
          modalDescription: fullCode.modalDescription,
          searchPlaceholder: fullCode.searchPlaceholder
        })
      )

      await modelRepository.delete({ challengeId: seed.id })
      await modelRepository.save(
        modelRepository.create({
          challengeId: seed.id,
          description: fullModels.description,
          searchPlaceholder: fullModels.searchPlaceholder,
          primaryButtons: fullModels.primaryButtons,
          tabs: fullModels.tabs,
          actions: fullModels.actions,
          modalTitle: fullModels.modalTitle,
          modalDescription: fullModels.modalDescription,
          models: fullModels.models
        })
      )
    }
  })
}
