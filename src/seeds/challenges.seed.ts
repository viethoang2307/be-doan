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
  rulesContent?: RulesSectionOverrides
  leaderboard?: Array<{
    displayName: string
    avatarUrl?: string
    rank: number
    score?: string | null
    entries?: number | null
    lastSubmission?: string | null
    joined?: string | null
  }>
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
    'Các thử thách được thiết kế theo tình huống thực tế, giúp đội thi xây dựng pipeline hoàn chỉnh từ thu thập dữ liệu đến tối ưu mô hình.',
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
  awards: [
    {
      title: 'Giải Nhất',
      prize: '100.000.000đ',
      description: 'Đội có tổng điểm cao nhất và báo cáo đáp ứng chuẩn kỹ thuật.'
    },
    {
      title: 'Giải Nhì',
      prize: '50.000.000đ',
      description: 'Đội đứng thứ hai với giải pháp ổn định, tài liệu rõ ràng.'
    },
    {
      title: 'Giải Ba',
      prize: '30.000.000đ',
      description: 'Đội đứng thứ ba với ý tưởng tương đối mới, trình bày thuyết phục.'
    }
  ],
  verification: {
    required: true,
    message: 'Bạn cần xác minh thông tin đội thi trước khi nộp bài.',
    cta: 'Xác minh ngay'
  },
  host: 'Phòng Thí Nghiệm Dữ Liệu',
  prizePool: '180.000.000đ',
  startDate: '2024-01-01',
  closeDate: '2024-03-01',
  mergerDate: '2024-02-20'
}

const withOverviewDefaults = (overrides: Partial<ChallengeOverviewContent> = {}): ChallengeOverviewContent => ({
  ...DEFAULT_OVERVIEW_CONTENT,
  ...overrides,
  tagline: overrides.tagline ?? DEFAULT_OVERVIEW_CONTENT.tagline,
  summary: overrides.summary ?? DEFAULT_OVERVIEW_CONTENT.summary,
  overviewParagraphs: overrides.overviewParagraphs ?? DEFAULT_OVERVIEW_CONTENT.overviewParagraphs,
  descriptionParagraphs: overrides.descriptionParagraphs ?? DEFAULT_OVERVIEW_CONTENT.descriptionParagraphs,
  evaluationCriteria: overrides.evaluationCriteria ?? DEFAULT_OVERVIEW_CONTENT.evaluationCriteria,
  awards: overrides.awards ?? DEFAULT_OVERVIEW_CONTENT.awards,
  verification: overrides.verification
    ? { ...DEFAULT_OVERVIEW_CONTENT.verification, ...overrides.verification }
    : DEFAULT_OVERVIEW_CONTENT.verification,
  host: overrides.host ?? DEFAULT_OVERVIEW_CONTENT.host,
  prizePool: overrides.prizePool ?? DEFAULT_OVERVIEW_CONTENT.prizePool,
  startDate: overrides.startDate ?? DEFAULT_OVERVIEW_CONTENT.startDate,
  closeDate: overrides.closeDate ?? DEFAULT_OVERVIEW_CONTENT.closeDate,
  mergerDate: overrides.mergerDate ?? DEFAULT_OVERVIEW_CONTENT.mergerDate
})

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
    description: 'Bạn cần đồng ý điều khoản chia sẻ dữ liệu để tải trên bộ dataset.',
    buttonLabel: 'Đồng ý & tải xuống'
  },
  actions: {
    joinLabel: 'Tham gia thử thách',
    downloadAllLabel: 'Tải tất cả'
  }
}

interface RulesSectionOverrides {
  description?: string
  summary?: string
  participationRules?: string[]
  ethics?: string[]
  commitments?: Array<{ title?: string; description?: string }>
  reportNotice?: { description?: string; contactEmail?: string }
}

const escapeRulesHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

const composeRulesHtml = (input: RulesSectionOverrides): string => {
  if (input.description) {
    return input.description
  }

  const parts: string[] = []

  if (input.summary) {
    parts.push('<p>' + escapeRulesHtml(input.summary) + '</p>')
  }

  if (input.participationRules?.length) {
    const items = input.participationRules
      .map((rule) => '<li>' + escapeRulesHtml(rule) + '</li>')
      .join('')
    parts.push('<h3>Quy định tham gia</h3><ul>' + items + '</ul>')
  }

  if (input.ethics?.length) {
    const items = input.ethics.map((rule) => '<li>' + escapeRulesHtml(rule) + '</li>').join('')
    parts.push('<h3>Đạo đức & ứng xử</h3><ul>' + items + '</ul>')
  }

  if (input.commitments?.length) {
    const items = input.commitments
      .map((item) => {
        const title = item.title ? '<strong>' + escapeRulesHtml(item.title) + '</strong>' : ''
        const description = item.description ? escapeRulesHtml(item.description) : ''
        const body = [title, description].filter(Boolean).join('<br />')
        return '<li>' + body + '</li>'
      })
      .join('')
    parts.push('<h3>Cam kết</h3><ul>' + items + '</ul>')
  }

  if (input.reportNotice?.description) {
    const contact = input.reportNotice.contactEmail
      ? ' Liên hệ: <a href="mailto:' +
        escapeRulesHtml(input.reportNotice.contactEmail) +
        '">' +
        escapeRulesHtml(input.reportNotice.contactEmail) +
        '</a>.'
      : ''
    parts.push(
      '<h3>Báo cáo vi phạm</h3><p>' + escapeRulesHtml(input.reportNotice.description) + contact + '</p>'
    )
  }

  return parts.join('').trim()
}

const DEFAULT_RULES_SECTIONS: RulesSectionOverrides = {
  summary: 'Keep every team aligned with the rules so the competition stays fair, transparent, and safe.',
  participationRules: [
    'Teams are limited to three members and must finish registration and identity verification before the deadline.',
    'Each day you can submit at most five times; the leaderboard records your best score.',
    'Do not share private test data or use assets that violate copyright.',
    'Winning notebooks must be published within 48 hours after results are announced.'
  ],
  ethics: [
    'Respect intellectual property and cite all sources clearly.',
    'Do not attack the platform or attempt to manipulate the leaderboard.',
    'The organizing committee may request reproductions of your results at any time.',
    'Violations can lead to disqualification and suspension from future seasons.'
  ],
  commitments: [
    {
      title: 'Team commitments',
      description: 'Participating means you accept all rules and responsibilities defined by the host.'
    },
    {
      title: 'Respect host decisions',
      description: "All disputes are resolved according to the published challenge rules and the host's final review."
    }
  ],
  reportNotice: {
    description: 'Report suspicious activities to the organizers so they can respond quickly.',
    contactEmail: 'compliance@ai-lab.vn'
  }
}

const DEFAULT_RULES_CONTENT: ChallengeRulesContent = {
  description: composeRulesHtml(DEFAULT_RULES_SECTIONS)
}

const withRulesDefaults = (overrides: RulesSectionOverrides = {}): ChallengeRulesContent => {
  if (overrides.description) {
    return { description: overrides.description }
  }

  const merged: RulesSectionOverrides = {
    summary: overrides.summary ?? DEFAULT_RULES_SECTIONS.summary,
    participationRules: overrides.participationRules ?? DEFAULT_RULES_SECTIONS.participationRules,
    ethics: overrides.ethics ?? DEFAULT_RULES_SECTIONS.ethics,
    commitments: overrides.commitments ?? DEFAULT_RULES_SECTIONS.commitments,
    reportNotice: overrides.reportNotice
      ? { ...DEFAULT_RULES_SECTIONS.reportNotice, ...overrides.reportNotice }
      : DEFAULT_RULES_SECTIONS.reportNotice
  }

  return { description: composeRulesHtml(merged) }
}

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
  description: 'Khám phá và tải sử dụng các mô hình tốt nhất cho thử thách {challengeName}.',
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
    description: 'Training data  1,460 rows  81 columns (Id + SalePrice + features)',
    size: '671.15 kB'
  },
  {
    name: 'test.csv',
    description: 'Test data  1,458 rows  80 feature columns (no SalePrice)',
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
        description: 'File dự đoán SalePrice đã chuẩn hóa để nộp lên leaderboard.',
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
      name: 'Kaggle Python 3.7  TPU disabled',
      linkLabel: 'Môi trường notebook',
      linkUrl: 'https://www.kaggle.com/code/gusthema/house-prices-prediction-using-tfdf/settings'
    },
    outputSize: '42.17 kB',
    downloadUrl: 'https://www.kaggle.com/code/gusthema/house-prices-prediction-using-tfdf/log',
    entries: [
      { time: '0.0s', step: 1, message: '[KaggleKernel] Starting execution in public mode' },
      { time: '2.4s', step: 2, message: 'Installing tensorflow-decision-forests==1.8.1' },
      { time: '19.8s', step: 3, message: 'Importing libraries and loading dataset (1,460 rows, 81 columns)' },
      { time: '48.2s', step: 4, message: 'Training RandomForestModel with 300 trees' },
      { time: '71.5s', step: 5, message: 'Out-of-bag evaluation: RMSE 0.123, R 0.91' },
      { time: '83.9s', step: 6, message: 'Writing submission_tfdf.csv and feature_importance.png to /kaggle/working' }
    ]
  },
  torch: {
    status: 'running',
    statusMessage: 'Queued for execution on GPU - expected start in ~2 minutes',
    runtime: '',
    accelerator: 'GPU T4 (requested)',
    environment: {
      name: 'Kaggle Python 3.10  PyTorch / TensorFlow',
      linkLabel: 'Thông tin môi trường',
      linkUrl: 'https://www.kaggle.com/code/jenny-kim/house-price-prediction-dual-pipeline/settings'
    },
    outputSize: '',
    entries: [
      { time: '0.0s', step: 1, message: 'Notebook queued. Waiting for available GPU worker' }
    ]
  }
}

const NOTEBOOK_DETAILS: Record<string, NotebookDetail> = {
  tfdf: {
    id: 'tfdf',
    title: 'House Prices Prediction using TFDF',
    author: 'Carlos Muoz',
    updatedAt: 'Cập nhật 2 năm trước',
    score: '12.8k',
    medal: 'gold',
    pinned: true,
    visibility: 'all',
    avatarUrl: 'https://i.pravatar.cc/120?img=15',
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
        content: 'Tạo biểu đồ phân phối SalePrice, kiểm tra missing value và chuẩn hóa dữ liệu trước khi huấn luyện.'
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
  },
  torch: {
    id: 'torch',
    title: 'House price prediction - PyTorch v TensorFlow',
    author: 'Jenny Kim',
    updatedAt: 'Cập nhật 1 ngày trước',
    score: '3.4k',
    visibility: ['all', 'shared'],
    avatarUrl: 'https://i.pravatar.cc/120?img=24',
    runtime: '32s',
    language: 'Python',
    tags: ['PyTorch', 'TensorFlow', 'Ensemble'],
    summary: 'So sánh hai pipeline PyTorch và TensorFlow với cùng preprocessing để đánh giá hiệu quả.',
    sections: [
      {
        id: 'overview',
        heading: 'Overview',
        type: 'markdown',
        content: 'Thiết lập hai pipeline độc lập, sau đó ensemble kết quả để dự đoán.'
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
  },
  'decision-trees': {
    id: 'decision-trees',
    title: 'cs209-week-6-decision-trees',
    author: 'Trần Anh',
    updatedAt: 'Cập nhật 2 ngày trước',
    score: '2.1k',
    visibility: ['all', 'yours'],
    avatarUrl: 'https://i.pravatar.cc/120?img=32',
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
  },
  top80: {
    id: 'top80',
    title: 'Notebook - House Price Prediction (Top 80 Rank)',
    author: 'Evelyn Zhou',
    updatedAt: 'Cập nhật 4 ngày trước',
    score: '11',
    visibility: ['all', 'bookmarks'],
    avatarUrl: 'https://i.pravatar.cc/120?img=40',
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
  },
  'vision-baseline': {
    id: 'vision-baseline',
    title: 'PCB Vision Baseline - YOLOv8',
    author: 'Lan Anh',
    updatedAt: 'Cập nhật 2 ngày trước',
    score: '2.6k',
    visibility: ['all', 'yours'],
    avatarUrl: 'https://i.pravatar.cc/120?img=70',
    runtime: '11m 24s',
    language: 'Python',
    tags: ['YOLOv8', 'Computer Vision', 'MLOps'],
    summary: 'Baseline chuẩn hóa pipeline huấn luyện YOLOv8 trên dữ liệu lỗi PCB với augmentations và metrics nội bộ.',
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
  },
  'deployment-playbook': {
    id: 'deployment-playbook',
    title: 'Deployment Playbook - Jetson Inference',
    author: 'Ngọc Lê',
    updatedAt: 'Cập nhật 10 giờ trước',
    score: '940',
    visibility: ['all', 'shared'],
    avatarUrl: 'https://i.pravatar.cc/120?img=74',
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
      tagline: 'Chung kết lập trình tuổi trẻ - bứt phá tương lai công nghệ',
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
          title: 'Trải nghiệm',
          weight: '25%',
          description: 'Giao diện trực quan, câu chuyện sản phẩm rõ ràng và khả năng mở rộng.'
        },
        {
          title: 'Thuyết trình',
          weight: '15%',
          description: 'Nội dung slide, phong thái trình bày và cấu trúc trả lời phản biện.'
        }
      ],
      awards: [
        { title: 'Hạng Nhất', prize: '120.000.000đ', description: 'Đội đạt điểm tổng cao nhất và có sản phẩm chạy ổn định.' },
        { title: 'Ý tưởng sáng tạo', prize: '30.000.000đ', description: 'Tôn vinh giải pháp có góc tiếp cận mới, giải quyết đúng pain-point.' },
        { title: 'Trình bày ấn tượng', prize: '20.000.000đ', description: 'Đội có phần demo và slide thuyết phục nhất.' }
      ],
      verification: {
        required: true,
        message: 'Xác minh thông tin thành viên và đơn vị trường học trước khi check-in chung kết.',
        cta: 'Gửi minh chứng'
      },
      host: 'Sở Giáo Dục TP.HCM & Phòng Thí Nghiệm Dữ Liệu',
      prizePool: '170.000.000đ',
      startDate: '2025-06-01',
      closeDate: '2025-07-26',
      mergerDate: '2025-07-20'
    },
    dataResources: {
      datasetDescription: 'Gồm dữ liệu hành vi học tập giờ lên lớp (CSV), bộ câu hỏi chuẩn hóa và API mô phỏng trường học.',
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
        'Mỗi đội tối đa 4 thành viên, có cả vấn giáo viên.',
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
      }
    ]
  },
  {
    id: 'duong-dua-2025-vong-bu-pha',
    name: 'U?NG UA L?P TRNH 2024-2025 - Vng B?t Ph',
    description:
      'Top 200 d?i tranh ti b?t ph với cc bi ton thu?t ton nng cao v gi?i php ?ng d?ng trn dữ liệu m? c?a thnh ph?.',
    organizer: 'Phòng Thí Nghiệm Dữ Liệu',
    phase: 'Vng 2 - B?t ph',
    bannerImage: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1200&q=80',
    logo: 'https://images.unsplash.com/photo-1523475472560-d2df97ec485c?auto=format&fit=crop&w=96&q=80',
    tags: ['C++', 'Python', 'Java'],
    participantsCount: 342,
    startDate: '2025-02-01',
    endDate: '2025-04-13',
    status: ChallengeStatus.ENDED,
    isFeatured: false,
    overviewContent: {
      tagline: 'u?ng dua b?t ph - t?i uu gi?i php dữ liệu d th?',
      summary:
        'Cc d?i du?c cung c?p b? dữ liệu giao thng, mi tru?ng v dn cu d? xy d?ng dashboard d? bo v đề xuất t?i uu v?n hnh.',
      overviewParagraphs: [
        'Bi ton chnh: d? don luu lu?ng giao thng theo gi? v đề xuất phn lu?ng thng minh d?a trn dữ liệu c?m bi?n.',
        'Cc d?i c?n k?t h?p m hnh h?c my với tr?c quan ho d? h?i d?ng c th? ra quy?t d?nh nhanh.'
      ],
      verification: {
        required: true,
        message: 'Xc minh l l?ch v k cam k?t b?o m?t dữ liệu d th?.',
        cta: 'Hon t?t NDA'
      },
      startDate: '2025-02-01',
      closeDate: '2025-04-13',
      mergerDate: '2025-04-05'
    },
    dataResources: {
      datasetDescription:
        'B? dữ liệu g?m traffic_flow.csv, environment_index.csv v b? m ph?ng s? ki?n d?c bi?t do thnh ph? cung c?p.',
      metadata: [
        { label: 'Ngu?n', value: 'S? GTVT TP.HCM' },
        { label: 'Cập nhật', value: 'Theo gi?' }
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
      'Internal 14-day AI Lab sprint focused on deploying a defect detection pipeline for the production assembly line.',
    organizer: 'AI Lab',
    phase: 'Spring Sprint 2025',
    bannerImage: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1200&q=80',
    logo: 'https://images.unsplash.com/photo-1581091870622-3401b4f9c71b?auto=format&fit=crop&w=96&q=80',
    tags: ['Private', 'Machine Learning', 'Vision'],
    participantsCount: 24,
    startDate: '2025-04-20',
    endDate: '2025-05-18',
    status: ChallengeStatus.ONGOING,
    isFeatured: false,
    overviewContent: {
      tagline: '14-day sprint to optimize the defect detection pipeline',
      summary:
        'Three cross-functional squads are aligned to ship a PCB defect detection stack that sustains 97% accuracy with inference below 60 ms.',
      overviewParagraphs: [
        'The sprint is structured into three workstreams: annotation readiness, model experimentation, and deployment hand-off.',
        'Daily checkpoints and burn-down charts keep every squad accountable and unblock dependencies quickly.'
      ],
      evaluationCriteria: [
        {
          title: 'Model accuracy',
          weight: '50%',
          description:
            'Evaluated by mAP@0.5 and recall across rare defect classes under mixed lighting environments.'
        },
        {
          title: 'Deployment readiness',
          weight: '30%',
          description:
            'Inference latency, model footprint, and compatibility with the NVIDIA Jetson deployment target.'
        },
        {
          title: 'Documentation & operations',
          weight: '20%',
          description:
            'Handover guides, validation checklists, and fallback runbooks for the production operations team.'
        }
      ],
      verification: {
        required: true,
        message: 'Only AI Lab members with active NDA can access the internal dataset.',
        cta: 'Request access'
      },
      host: 'AI Lab - Internal',
      prizePool: 'Internal goals only',
      startDate: '2025-04-20',
      closeDate: '2025-05-18',
      mergerDate: '2025-05-16'
    },
    dataResources: {
      datasetDescription:
        'Internal industrial-camera dataset at 4K resolution split into train/val/test with intentionally skewed defect ratios.',
      datasetFiles: [
        { name: 'train-tiles.zip', description: 'Production line image tiles (~15 GB).' },
        { name: 'val-tiles.zip', description: 'Balanced validation split across defect classes.' },
        { name: 'gt_annotations.json', description: 'Polygon annotations and defect taxonomy.' }
      ],
      downloadCommand: 'aws s3 sync s3://ai-lab-private/ml-sprint-2025 ./datasets --profile ai-lab'
    },
    rulesContent: {
      summary: 'Follow internal NDA policies and sensitive data handling procedures.',
      participationRules: [
        'Do not copy internal datasets outside of the protected network.',
        'Source code must remain in the corporate GitLab group.',
        'Inference logs must be retained to support audits and traceability.'
      ]
    },
    leaderboard: [
      {
        displayName: 'lananh.ai',
        avatarUrl: 'https://i.pravatar.cc/100?img=70',
        rank: 1,
        score: '0.00044',
        entries: 18,
        lastSubmission: 'Updated 2 hours ago',
        joined: 'Joined 2023-05-12'
      },
      {
        displayName: 'huyennn.lab',
        avatarUrl: 'https://i.pravatar.cc/100?img=72',
        rank: 2,
        score: '0.00046',
        entries: 16,
        lastSubmission: 'Updated 5 hours ago',
        joined: 'Joined 2023-11-02'
      },
      {
        displayName: 'ngocle.ai',
        avatarUrl: 'https://i.pravatar.cc/100?img=74',
        rank: 3,
        score: '0.00048',
        entries: 14,
        lastSubmission: 'Updated 1 day ago',
        joined: 'Joined 2024-01-20'
      }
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
              description: 'Ảnh train dạng lát gạch 1024x1024 kèm label defect/no-defect.',
              size: '36.5 GB'
            },
            {
              name: 'val-tiles.zip',
              description: 'Ảnh validation cân bằng từng lớp lỗi.',
              size: '7.1 GB'
            }
          ],
          preview: 'DefectClass,Description\nscratch,Trầy lớp bề mặt\nmissing_component,Thiếu linh kiện\nmisalignment,Lệch chân hàn'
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
            name: 'Internal Kubeflow  PyTorch 2.2',
            linkLabel: 'Xem job',
            linkUrl: 'https://kubeflow.ai-lab/jobs/vision-baseline'
          },
          outputSize: '1.2 GB',
          entries: [
            { time: '00:05', step: 1, message: 'Mounting S3 dataset shards' },
            { time: '07:42', step: 58, message: 'Epoch 10/80: mAP 0.912 (best so far)' },
            { time: '61:27', step: 456, message: 'Exporting best weights to /mnt/output' }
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
        logs: null
      }
    ]
    ,
    code: {
      description: 'Notebook sprint nội bộ AI Lab: quản lý baseline thị giác máy tính và playbook triển khai.'
    },
    models: {
      description: 'Thư viện mô hình nội bộ để kiểm thử cho sprint {challengeName}.',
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
      'Hackathon n?i b? t?p trung vo m ph?ng t?n cng v phng th? h? th?ng, pht hi?n l? h?ng trong ki?n trc microservice.',
    organizer: 'Security Guild',
    phase: 'Hackathon qu 4',
    bannerImage: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80',
    logo: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=96&q=80',
    tags: ['Private', 'Security', 'DevSecOps'],
    participantsCount: 48,
    startDate: '2024-11-01',
    endDate: '2024-12-12',
    status: ChallengeStatus.UPCOMING,
    isFeatured: false,
    overviewContent: {
      tagline: '48 gi? Red Team vs Blue Team trn ki?n trc microservice',
      summary:
        'Cc d?i chia thnh Red/Blue Team d? m ph?ng t?n cng chu?i cung ?ng, ki?m th? b?o m?t v l?p k? ho?ch ?ng c?u s? c?.',
      verification: {
        required: true,
        message: 'C?n xc minh quy?n truy c?p SOC v k cam k?t b?o m?t.',
        cta: 'ang k tham gia'
      },
      startDate: '2024-11-01',
      closeDate: '2024-12-12',
      mergerDate: '2024-12-09'
    },
    dataResources: {
      datasetDescription:
        'Bao g?m log m?ng, log ?ng d?ng v dataset s? ki?n gi? l?p ph?c v? phn tch b?t thu?ng.'
    },
    rulesContent: {
      participationRules: [
        'Khng t?n cng ngoi ph?m vi sandbox.',
        'Bo co m?i pht hi?n zero-day ngay cho Ban t? ch?c.',
        'Tun th? chnh sch x? l dữ liệu nh?y c?m.'
      ],
      ethics: [
        'Khng ti?t l? thng tin l? h?ng ra bn ngoi.',
        'Tun th? lu?t php v chnh sch CNTT n?i b?.'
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
    name: 'U?NG UA L?P TRNH 2024-2025 - Vng Ch?y ',
    description:
      'Vng m? mn c?a chu?i du?ng dua l?p trnh, t?p trung vo k? nang thu?t ton co b?n, SQL v visualisation.',
    organizer: 'Phòng Thí Nghiệm Dữ Liệu',
    phase: 'Vng 1 - Kh?i d?ng',
    bannerImage: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1200&q=80',
    logo: 'https://images.unsplash.com/photo-1516116216624-53e697fedbea?auto=format&fit=crop&w=96&q=80',
    tags: ['Python', 'Java', 'C++'],
    participantsCount: 1170,
    startDate: '2024-11-01',
    endDate: '2025-02-23',
    status: ChallengeStatus.ENDED,
    isFeatured: false,
    overviewContent: {
      tagline: 'Kh?i d?ng du?ng dua - c?ng c? n?n t?ng thu?t ton & dữ liệu',
      summary:
        'Vng ch?y d ko di 10 tu?n gip d?i thi lm quen với format cu?c thi, t? bi ton warm-up d?n miniproject phn tch dữ liệu.',
      overviewParagraphs: [
        'M?i tu?n pht hnh 2 bi thu?t ton v 1 thử thách phn tch dữ liệu nh?.',
        'Cc d?i tch di?m lin t?c d? tch lu? l?i th? tru?c khi bu?c vo vng b?t ph.'
      ],
      verification: {
        required: true,
        message: 'Xc nh?n thng tin d?i tru?c khi chuy?n sang vng b?t ph.',
        cta: 'Xc nh?n d?i hnh'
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
    name: 'CODEWAR MID SCHOOL EDITION - Tu?n 4',
    description: 'B?ng d?u tu?n #4 CODEWAR dnh cho h?c sinh THCS với ch? d? Game logic & Simulation.',
    organizer: 'Phòng Thí Nghiệm Dữ Liệu',
    phase: 'Tu?n 4',
    bannerImage: 'https://images.unsplash.com/photo-1587620931276-d97f4253cdee?auto=format&fit=crop&w=1200&q=80',
    logo: 'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=96&q=80',
    tags: ['Python', 'Algorithm', 'Game'],
    participantsCount: 222,
    startDate: '2024-03-10',
    endDate: '2024-04-14',
    status: ChallengeStatus.ENDED,
    isFeatured: false,
    overviewContent: {
      tagline: 'Tu?n 4 - M ph?ng game v chi?n thu?t nang lu?ng',
      summary:
        'Cc d?i gi?i bi ton m ph?ng tr choi thu th?p nang lu?ng, với yu c?u vi?t thu?t ton heuristic v t?i uu chi?n lu?c.',
      verification: {
        required: true,
        message: 'G?i m ngu?n bot d? ban t? ch?c ki?m tra tru?c khi cng b? gi?i.',
        cta: 'N?p m ngu?n'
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
    name: 'CODEWAR MID SCHOOL EDITION - Tu?n 3',
    description: 'B?ng d?u tu?n #3 CODEWAR với ch? d? AI & l?p trnh Python.',
    organizer: 'Phòng Thí Nghiệm Dữ Liệu',
    phase: 'Tu?n 3',
    bannerImage: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1200&q=80',
    logo: 'https://images.unsplash.com/photo-1545239351-1141bd82e8a6?auto=format&fit=crop&w=96&q=80',
    tags: ['Python', 'JavaScript', 'AI'],
    participantsCount: 219,
    startDate: '2024-02-15',
    endDate: '2024-04-07',
    status: ChallengeStatus.ENDED,
    isFeatured: false,
    overviewContent: {
      tagline: 'Tu?n 3 - AI co b?n v tu duy l?p trnh',
      summary:
        'Bi ton chnh: xy d?ng b? phn lo?i c?m xc van b?n ti?ng Vi?t b?ng cc k? thu?t h?c my n?n t?ng.',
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
    description: 'Th? thch l?p trnh hng tu?n dnh cho c?ng d?ng CODEWAR, t?p trung vo gi?i thu?t t?i uu.',
    organizer: 'Phòng Thí Nghiệm Dữ Liệu',
    phase: 'Tu?n 67',
    bannerImage: 'https://images.unsplash.com/photo-1517430816045-df4b7de11d1d?auto=format&fit=crop&w=1200&q=80',
    logo: 'https://images.unsplash.com/photo-1534308143481-c55f00be8bd7?auto=format&fit=crop&w=96&q=80',
    tags: ['Sasuke', 'Java', 'Python'],
    participantsCount: 132,
    startDate: '2021-09-20',
    endDate: '2021-10-25',
    status: ChallengeStatus.ENDED,
    isFeatured: false,
    overviewContent: {
      tagline: 'Sasuke #67 - Nng cao k? nang thu?t ton t?i uu',
      summary:
        'Cc bi ton xoay quanh ch? d? dynamic programming, d? th? tr?ng s? l?n v t?i uu ho truy v?n online.',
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
      'Cu?c thi l?p trnh thng 7/2021 với ch? d? xy d?ng h? th?ng đề xuất s?n ph?m cho ngnh bn l?.',
    organizer: 'Phòng Thí Nghiệm Dữ Liệu',
    phase: 'Thng 7/2021',
    bannerImage: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1200&q=80',
    logo: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=96&q=80',
    tags: ['Challenger', 'Code', 'C#', 'C++', 'Java', 'Python'],
    participantsCount: 856,
    startDate: '2021-07-01',
    endDate: '2021-07-30',
    status: ChallengeStatus.ENDED,
    isFeatured: false,
    overviewContent: {
      tagline: 'Xy d?ng h? th?ng g?i  s?n ph?m cho chu?i bn l? ton qu?c',
      summary:
        'M?i d?i pht tri?n pipeline ETL, m hnh g?i  v dashboard KPI nh?m tang doanh thu gi? hng cho.',
      overviewParagraphs: [
        'B? dữ liệu ch?a giao d?ch 6 thng c?a 1,2 tri?u khch hng t? 120 c?a hng.',
        'Yu c?u xy d?ng hai m-dun: d? don s?n ph?m mua km v c nhn ho voucher.'
      ],
      evaluationCriteria: [
        {
          title: 'Ch? s? m hnh',
          weight: '55%',
          description: 'MAP@10, precision m?u push notification v uplift doanh thu gi? l?p.'
        },
        {
          title: 'Gi?i php v?n hnh',
          weight: '25%',
          description: 'Thi?t k? pipeline ETL, batch vs realtime v k? ho?ch gim st.'
        },
        {
          title: 'Business Impact',
          weight: '20%',
          description: 'M?c d? ph h?p KPI, k? ho?ch tri?n khai th?c t? v tnh minh b?ch.'
        }
      ],
      verification: {
        required: true,
        message: 'C?n k th?a thu?n x? l dữ liệu khch hng gi? l?p.',
        cta: 'K th?a thu?n'
      },
      prizePool: '300.000.000?'
    },
    dataResources: {
      datasetDescription: 'Bao g?m giao d?ch POS, dữ liệu khch hng CRM v b?ng s?n ph?m.',
      datasetFiles: [
        { name: 'transactions.parquet', description: 'Giao d?ch t?ng s?n ph?m (Parquet).' },
        { name: 'customers.csv', description: 'Thng tin khch hng gi? l?p.' },
        { name: 'products.csv', description: 'Danh m?c s?n ph?m chu?n ho.' }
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
          leaderboardRepository.create({
            challengeId: seed.id,
            displayName: entry.displayName,
            avatarUrl: entry.avatarUrl ?? undefined,
            rank: entry.rank,
            score: entry.score ?? null,
            entries: entry.entries ?? 0,
            lastSubmission: entry.lastSubmission ?? null,
            joined: entry.joined ?? null
          })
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
          awards: fullOverview.awards,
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





