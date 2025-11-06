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
import { ChallengeEvaluationCriterion } from '@/models/entity/challengeEvaluationCriterion.entity'
import { ChallengeDataFile } from '@/models/entity/challengeDataFile.entity'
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
  awards: {
    first: 1000,
    second: 500,
    third: 300
  },
  host: 'Phòng Thí Nghiệm Dữ Liệu',
  prizePool: '180.000.000đ',
  startDate: '2024-01-01'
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
  host: overrides.host ?? DEFAULT_OVERVIEW_CONTENT.host,
  prizePool: overrides.prizePool ?? DEFAULT_OVERVIEW_CONTENT.prizePool,
  startDate: overrides.startDate ?? DEFAULT_OVERVIEW_CONTENT.startDate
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
}


const DEFAULT_RULES_SECTIONS: RulesSectionOverrides = {
  description: `
<p>Giữ cho mọi đội tuân thủ các quy tắc để cuộc thi công bằng, minh bạch và an toàn.</p>

<h3>Quy định tham gia</h3>
<ul>
  <li>Đội được giới hạn ba thành viên và phải hoàn thành đăng ký và xác minh danh tính trước hạn chót.</li>
  <li>Mỗi ngày bạn có thể nộp tối đa năm lần; bảng xếp hạng ghi lại điểm tốt nhất của bạn.</li>
  <li>Không chia sẻ dữ liệu kiểm tra riêng tư hoặc sử dụng tài sản vi phạm bản quyền.</li>
  <li>Notebook chiến thắng phải được xuất bản trong vòng 48 giờ sau khi công bố kết quả.</li>
</ul>

<h3>Đạo đức & ứng xử</h3>
<ul>
  <li>Tôn trọng sở hữu trí tuệ và trích dẫn tất cả nguồn một cách rõ ràng.</li>
  <li>Không tấn công nền tảng hoặc cố gắng thao túng bảng xếp hạng.</li>
  <li>Ban tổ chức có thể yêu cầu tái tạo kết quả của bạn bất cứ lúc nào.</li>
  <li>Vi phạm có thể dẫn đến loại bỏ và đình chỉ khỏi các mùa trong tương lai.</li>
</ul>

<h3>Cam kết</h3>
<ul>
  <li><strong>Cam kết của đội</strong><br />Tham gia có nghĩa là bạn chấp nhận tất cả các quy tắc và trách nhiệm được xác định bởi chủ nhà.</li>
  <li><strong>Tôn trọng quyết định của chủ nhà</strong><br />Tất cả tranh chấp được giải quyết theo các quy tắc thử thách đã công bố và đánh giá cuối cùng của chủ nhà.</li>
</ul>

<h3>Báo cáo vi phạm</h3>
<p>Báo cáo các hoạt động đáng ngờ cho ban tổ chức để họ có thể phản hồi nhanh chóng. Liên hệ: <a href="mailto:compliance@ai-lab.vn">compliance@ai-lab.vn</a>.</p>
  `.trim()
}

const DEFAULT_RULES_CONTENT: ChallengeRulesContent = {
  description: DEFAULT_RULES_SECTIONS.description || ''
}

const withRulesDefaults = (overrides: RulesSectionOverrides = {}): ChallengeRulesContent => {
  return { 
    description: overrides.description || DEFAULT_RULES_SECTIONS.description || ''
  }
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
  banner: overrides.banner ? { ...DEFAULT_DATA_RESOURCES.banner, ...overrides.banner } : DEFAULT_DATA_RESOURCES.banner,
  actions: overrides.actions
    ? { ...DEFAULT_DATA_RESOURCES.actions, ...overrides.actions }
    : DEFAULT_DATA_RESOURCES.actions
})

const DEFAULT_CODE_META: ChallengeCodeSeed = {
  description:
    'Khám phá notebook nổi bật của cộng đồng cho thử thách này, sao chép để chỉnh sửa và theo dõi các bài bạn đã lưu.',
  tabs: [
    { value: 'all', label: 'Tất cả' },
    { value: 'yours', label: 'Công việc của bạn' },
    { value: 'shared', label: 'Chia sẻ với bạn' },
    { value: 'bookmarks', label: 'Đánh dấu' }
  ],
  actions: [
    { type: 'copy_edit', label: 'Sao chép và chỉnh sửa trong notebook' },
    { type: 'download', label: 'Tải xuống' },
    { type: 'add_collection', label: 'Thêm vào bộ sưu tập' },
    { type: 'bookmark', label: 'Đánh dấu' }
  ],
  primaryButtons: {
    newNotebook: '+ Notebook mới',
    filters: 'Bộ lọc'
  },
  modalTitle: 'Hành động notebook',
  modalDescription: 'Chọn điều bạn muốn làm với notebook này.',
  searchPlaceholder: 'Tìm kiếm notebook'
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
  searchPlaceholder: 'Tìm kiếm mô hình',
  primaryButtons: { create: '+ Tạo mô hình', filters: 'Bộ lọc' },
  tabs: [
    { value: 'all', label: 'Tất cả' },
    { value: 'yours', label: 'Công việc của bạn' },
    { value: 'shared', label: 'Chia sẻ với bạn' }
  ],
  actions: [
    { type: 'new_model', label: 'Notebook mới' },
    { type: 'download', label: 'Tải xuống' }
  ],
  modalTitle: 'Hành động mô hình',
  modalDescription: 'Thao tác với {modelName}.',
  models: []
}

const withModelsDefaults = (overrides: ChallengeModelSeed = {}): Required<ChallengeModelSeed> => ({
  description: overrides.description ?? DEFAULT_MODEL_META.description ?? '',
  searchPlaceholder: overrides.searchPlaceholder ?? DEFAULT_MODEL_META.searchPlaceholder ?? 'Tìm kiếm mô hình',
  primaryButtons: overrides.primaryButtons ?? DEFAULT_MODEL_META.primaryButtons ?? {},
  tabs: overrides.tabs ?? (DEFAULT_MODEL_META.tabs ?? []),
  actions: overrides.actions ?? (DEFAULT_MODEL_META.actions ?? []),
  modalTitle: overrides.modalTitle ?? DEFAULT_MODEL_META.modalTitle ?? 'Hành động mô hình',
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
      awards: {
        first: 1200,
        second: 500,
        third: 300
      },
      host: 'Sở Giáo Dục TP.HCM & Phòng Thí Nghiệm Dữ Liệu',
      prizePool: '170.000.000đ',
      startDate: '2025-06-01',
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
      ]
    },
    rulesContent: {
      description: `
<h3>Quy định tham gia</h3>
<ul>
  <li>Mỗi đội tối đa 4 thành viên, có cả vấn giáo viên.</li>
  <li>Đội phải nộp cam kết sử dụng dữ liệu học sinh mẫu, không chứa thông tin cá nhân thật.</li>
  <li>Bản quyền sản phẩm thuộc về đội thi, nhưng ban tổ chức có quyền truyền thông kết quả.</li>
</ul>

<h3>Đạo đức & ứng xử</h3>
<ul>
  <li>Không thu thập dữ liệu học sinh ngoài phạm vi cho phép.</li>
  <li>Không dùng AI sinh nội dung gây hiểu nhầm hoặc vi phạm bản quyền.</li>
  <li>Minh bạch mã nguồn và quy trình đánh giá.</li>
</ul>

<h3>Cam kết</h3>
<ul>
  <li><strong>Chia sẻ tri thức</strong><br />Top 5 đội chia sẻ workshop về phương pháp xây dựng sản phẩm.</li>
</ul>
      `.trim()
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
    name: 'VÒNG ĐUA LẬP TRÌNH 2024-2025 - Vòng Bắt Phá',
    description:
      'Top 200 đội tranh tài bắt phá với các bài toán thuật toán nâng cao và giải pháp ứng dụng trên dữ liệu mở của thành phố.',
    organizer: 'Phòng Thí Nghiệm Dữ Liệu',
    phase: 'Vòng 2 - Bắt phá',
    bannerImage: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1200&q=80',
    logo: 'https://images.unsplash.com/photo-1523475472560-d2df97ec485c?auto=format&fit=crop&w=96&q=80',
    tags: ['C++', 'Python', 'Java'],
    startDate: '2025-02-01',
    endDate: '2025-04-13',
    status: ChallengeStatus.ENDED,
    isFeatured: false,
    overviewContent: {
      tagline: 'Vòng đua bắt phá - tối ưu giải pháp dữ liệu đô thị',
      summary:
        'Các đội được cung cấp bộ dữ liệu giao thông, môi trường và dân cư để xây dựng dashboard để bảo vệ đề xuất tối ưu vận hành.',
      overviewParagraphs: [
        'Bài toán chính: dự đoán lưu lượng giao thông theo giờ và đề xuất phân luồng thông minh dựa trên dữ liệu cảm biến.',
        'Các đội cần kết hợp mô hình học máy với trực quan hóa để hội đồng có thể ra quyết định nhanh.'
      ],
      evaluationCriteria: [
        {
          title: 'Độ chính xác dự đoán',
          weight: '50%',
          description: 'Đánh giá MAE, RMSE trên tập test. Mô hình phải dự đoán chính xác lưu lượng giao thông theo giờ.'
        },
        {
          title: 'Dashboard & Visualization',
          weight: '30%',
          description: 'Giao diện trực quan, dễ sử dụng. Biểu đồ rõ ràng giúp ra quyết định nhanh chóng.'
        },
        {
          title: 'Khả năng triển khai',
          weight: '20%',
          description: 'Giải pháp có thể tích hợp vào hệ thống thành phố. Tài liệu kỹ thuật đầy đủ.'
        }
      ],
      startDate: '2025-02-01',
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
    name: 'NỘI BỘ - AI LAB SPRINT 2025',
    description:
      'Sprint nội bộ 14 ngày của AI Lab tập trung vào triển khai pipeline phát hiện lỗi cho dây chuyền sản xuất.',
    organizer: 'AI Lab',
    phase: 'Sprint Mùa Xuân 2025',
    bannerImage: 'https://images.unsplash.com/photo-1555255707-c07966088b7b?auto=format&fit=crop&w=1200&q=80',
    logo: 'https://images.unsplash.com/photo-1555949963-ff9fe0c870eb?auto=format&fit=crop&w=96&q=80',
    tags: ['Nội bộ', 'Học máy', 'Thị giác máy tính'],
    startDate: '2025-04-20',
    endDate: '2025-05-18',
    status: ChallengeStatus.ONGOING,
    isFeatured: false,
    overviewContent: {
      tagline: 'Sprint 14 ngày để tối ưu hóa pipeline phát hiện lỗi',
      summary:
        'Ba đội đa chức năng được sắp xếp để triển khai hệ thống phát hiện lỗi PCB duy trì độ chính xác 97% với thời gian suy luận dưới 60 ms.',
      overviewParagraphs: [
        'Sprint được cấu trúc thành ba luồng công việc: sẵn sàng chú thích, thử nghiệm mô hình và bàn giao triển khai.',
        'Các điểm kiểm tra hàng ngày và biểu đồ burn-down giúp mỗi đội có trách nhiệm và giải quyết phụ thuộc nhanh chóng.'
      ],
      evaluationCriteria: [
        {
          title: 'Độ chính xác mô hình',
          weight: '50%',
          description:
            'Được đánh giá bằng mAP@0.5 và recall trên các lớp lỗi hiếm trong môi trường ánh sáng hỗn hợp.'
        },
        {
          title: 'Sẵn sàng triển khai',
          weight: '30%',
          description:
            'Độ trễ suy luận, dung lượng mô hình và tương thích với mục tiêu triển khai NVIDIA Jetson.'
        },
        {
          title: 'Tài liệu & vận hành',
          weight: '20%',
          description:
            'Hướng dẫn bàn giao, danh sách kiểm tra xác thực và runbook dự phòng cho đội vận hành sản xuất.'
        }
      ],
      host: 'AI Lab - Nội bộ',
      prizePool: 'Chỉ mục tiêu nội bộ',
      startDate: '2025-04-20',
    },
    dataResources: {
      datasetDescription:
        'Bộ dữ liệu camera công nghiệp nội bộ ở độ phân giải 4K được chia thành train/val/test với tỷ lệ lỗi được cố ý làm lệch.',
      datasetFiles: [
        {
          name: 'train-tiles.zip',
          description: 'Ảnh lát từ dây chuyền sản xuất (~15 GB).',
          filePath: 'https://res.cloudinary.com/demo/raw/upload/sample_data/train-tiles.zip',
          fileSize: 16106127360,
          fileType: 'application/zip'
        },
        {
          name: 'val-tiles.zip',
          description: 'Phân tách validation cân bằng trên các lớp lỗi.',
          filePath: 'https://res.cloudinary.com/demo/raw/upload/sample_data/val-tiles.zip',
          fileSize: 3221225472,
          fileType: 'application/zip'
        },
        {
          name: 'gt_annotations.json',
          description: 'Chú thích đa giác và phân loại lỗi.',
          filePath: 'https://res.cloudinary.com/demo/raw/upload/sample_data/gt_annotations.json',
          fileSize: 4567890,
          fileType: 'application/json'
        }
      ]
    },
    rulesContent: {
      description: `
<p>Tuân theo chính sách NDA nội bộ và quy trình xử lý dữ liệu nhạy cảm.</p>

<h3>Quy định tham gia</h3>
<ul>
  <li>Không sao chép bộ dữ liệu nội bộ ra ngoài mạng được bảo vệ.</li>
  <li>Mã nguồn phải được giữ trong nhóm GitLab của công ty.</li>
  <li>Nhật ký suy luận phải được lưu giữ để hỗ trợ kiểm toán và truy vết.</li>
</ul>
      `.trim()
    },
    leaderboard: [
      {
        displayName: 'lananh.ai',
        avatarUrl: 'https://i.pravatar.cc/100?img=70',
        rank: 1,
        score: '0.00044',
        entries: 18,
        lastSubmission: 'Cập nhật 2 giờ trước',
        joined: 'Tham gia 2023-05-12'
      },
      {
        displayName: 'huyennn.lab',
        avatarUrl: 'https://i.pravatar.cc/100?img=72',
        rank: 2,
        score: '0.00046',
        entries: 16,
        lastSubmission: 'Cập nhật 5 giờ trước',
        joined: 'Tham gia 2023-11-02'
      },
      {
        displayName: 'ngocle.ai',
        avatarUrl: 'https://i.pravatar.cc/100?img=74',
        rank: 3,
        score: '0.00048',
        entries: 14,
        lastSubmission: 'Cập nhật 1 ngày trước',
        joined: 'Tham gia 2024-01-20'
      }
    ],
    notebooks: [
      {
        id: 'vision-baseline',
        detail: NOTEBOOK_DETAILS['vision-baseline'],
        input: {
          summary: {
            dataset: 'Bộ dữ liệu phát hiện lỗi PCB',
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
          preview: 'LớpLỗi,MôTả\nscratch,Trầy lớp bề mặt\nmissing_component,Thiếu linh kiện\nmisalignment,Lệch chân hàn'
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
          statusMessage: 'Huấn luyện hoàn tất - mAP tốt nhất 0.956',
          runtime: '01:11:35',
          accelerator: 'NVIDIA A100',
          environment: {
            name: 'Kubeflow Nội bộ  PyTorch 2.2',
            linkLabel: 'Xem job',
            linkUrl: 'https://kubeflow.ai-lab/jobs/vision-baseline'
          },
          outputSize: '1.2 GB',
          entries: [
            { time: '00:05', step: 1, message: 'Gắn kết các phân đoạn dữ liệu S3' },
            { time: '07:42', step: 58, message: 'Epoch 10/80: mAP 0.912 (tốt nhất cho đến nay)' },
            { time: '61:27', step: 456, message: 'Xuất trọng số tốt nhất ra /mnt/output' }
          ]
        }
      },
      {
        id: 'deployment-playbook',
        detail: NOTEBOOK_DETAILS['deployment-playbook'],
        input: {
          summary: {
            dataset: 'Artifacts triển khai PCB Vision',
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
          owner: 'Đội Vision',
          framework: 'Ultralytics',
          updatedAt: 'Cập nhật 6 giờ trước',
          usage: '42 lần chạy',
          visibility: ['all', 'shared'],
          avatarUrl: 'https://i.pravatar.cc/120?img=52',
          pinned: true
        },
        {
          id: 'tabnet-drift-monitor',
          name: 'TabNet Drift Monitor',
          owner: 'Đội AI Ops',
          framework: 'PyTorch Lightning',
          updatedAt: 'Cập nhật 1 ngày trước',
          usage: '18 lần chạy',
          visibility: ['all', 'yours'],
          avatarUrl: 'https://i.pravatar.cc/120?img=58'
        },
        {
          id: 'ensemble-v3',
          name: 'Ensemble V3 - Vision + Tabular',
          owner: 'Lan Anh',
          framework: 'Hybrid',
          updatedAt: 'Cập nhật 3 giờ trước',
          usage: '11 lần chạy',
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
    startDate: '2024-11-01',
    endDate: '2024-12-12',
    status: ChallengeStatus.UPCOMING,
    isFeatured: false,
    overviewContent: {
      tagline: '48 giờ Red Team vs Blue Team trên kiến trúc microservice',
      summary:
        'Các đội chia thành Red/Blue Team để mô phỏng tấn công chuỗi cung ứng, kiểm thử bảo mật và lập kế hoạch ứng cứu sự cố.',
      evaluationCriteria: [
        {
          title: 'Kỹ năng tấn công (Red Team)',
          weight: '40%',
          description: 'Số lượng lỗ hổng phát hiện, mức độ nghiêm trọng và kỹ thuật khai thác.'
        },
        {
          title: 'Kỹ năng phòng thủ (Blue Team)',
          weight: '40%',
          description: 'Thời gian phát hiện, phản ứng sự cố và khôi phục hệ thống.'
        },
        {
          title: 'Báo cáo & Documentation',
          weight: '20%',
          description: 'Chất lượng báo cáo kỹ thuật, proof of concept và khuyến nghị khắc phục.'
        }
      ],
      startDate: '2024-11-01',
    },
    dataResources: {
      datasetDescription:
        'Bao gồm log mạng, log ứng dụng và dataset sự kiện giả lập phục vụ phân tích bất thường.'
    },
    rulesContent: {
      description: `
<h3>Quy định tham gia</h3>
<ul>
  <li>Không tấn công ngoài phạm vi sandbox.</li>
  <li>Báo cáo mọi phát hiện zero-day ngay cho Ban tổ chức.</li>
  <li>Tuân thủ chính sách xử lý dữ liệu nhạy cảm.</li>
</ul>

<h3>Đạo đức & ứng xử</h3>
<ul>
  <li>Không tiết lộ thông tin lỗ hổng ra bên ngoài.</li>
  <li>Tuân thủ luật pháp và chính sách CNTT nội bộ.</li>
</ul>
      `.trim()
    },
    leaderboard: [
      { displayName: 'redteam.alpha', avatarUrl: 'https://i.pravatar.cc/100?img=77', rank: 1 },
      { displayName: 'bluecore', avatarUrl: 'https://i.pravatar.cc/100?img=78', rank: 2 },
      { displayName: 'cyberfox', avatarUrl: 'https://i.pravatar.cc/100?img=79', rank: 3 }
    ]
  },
  {
    id: 'duong-dua-2025-vong-chay-da',
    name: 'VÒNG ĐUA LẬP TRÌNH 2024-2025 - Vòng Chạy',
    description:
      'Vòng mở màn của chuỗi đường đua lập trình, tập trung vào kỹ năng thuật toán cơ bản, SQL và visualisation.',
    organizer: 'Phòng Thí Nghiệm Dữ Liệu',
    phase: 'Vòng 1 - Khởi động',
    bannerImage: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1200&q=80',
    logo: 'https://images.unsplash.com/photo-1516116216624-53e697fedbea?auto=format&fit=crop&w=96&q=80',
    tags: ['Python', 'Java', 'C++'],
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
        'Các đội tích điểm liên tục để tích lũy lợi thế trước khi bước vào vòng bắt phá.'
      ],
      evaluationCriteria: [
        {
          title: 'Thuật toán',
          weight: '60%',
          description: 'Độ chính xác, độ phức tạp thời gian và khả năng xử lý test case edge.'
        },
        {
          title: 'Phân tích dữ liệu',
          weight: '30%',
          description: 'Chất lượng SQL queries, data visualization và insights từ dữ liệu.'
        },
        {
          title: 'Code quality',
          weight: '10%',
          description: 'Code sạch, có comments, dễ đọc và follow best practices.'
        }
      ],
      startDate: '2024-11-01',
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
    description: 'Bảng đấu tuần #4 CODEWAR dành cho học sinh THCS với chủ đề Game logic & Simulation.',
    organizer: 'Phòng Thí Nghiệm Dữ Liệu',
    phase: 'Tuần 4',
    bannerImage: 'https://images.unsplash.com/photo-1587620931276-d97f4253cdee?auto=format&fit=crop&w=1200&q=80',
    logo: 'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=96&q=80',
    tags: ['Python', 'Algorithm', 'Game'],
    startDate: '2024-03-10',
    endDate: '2024-04-14',
    status: ChallengeStatus.ENDED,
    isFeatured: false,
    overviewContent: {
      tagline: 'Tuần 4 - Mô phỏng game và chiến thuật năng lượng',
      summary:
        'Các đội giải bài toán mô phỏng trò chơi thu thập năng lượng, với yêu cầu viết thuật toán heuristic và tối ưu chiến lược.',
      evaluationCriteria: [
        {
          title: 'Chiến thuật game',
          weight: '70%',
          description: 'Điểm số đạt được trong game simulation, khả năng thu thập năng lượng tối đa.'
        },
        {
          title: 'Thuật toán',
          weight: '20%',
          description: 'Độ phức tạp thuật toán, tính tối ưu và khả năng scale với bản đồ lớn.'
        },
        {
          title: 'Code quality',
          weight: '10%',
          description: 'Cấu trúc code rõ ràng, dễ hiểu và có comments.'
        }
      ]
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
    startDate: '2024-02-15',
    endDate: '2024-04-07',
    status: ChallengeStatus.ENDED,
    isFeatured: false,
    overviewContent: {
      tagline: 'Tuần 3 - AI cơ bản và tư duy lập trình',
      summary:
        'Bài toán chính: xây dựng bộ phân loại cảm xúc văn bản tiếng Việt bằng các kỹ thuật học máy nền tảng.',
      evaluationCriteria: [
        {
          title: 'Độ chính xác model',
          weight: '60%',
          description: 'Accuracy, F1-score trên tập test. Model phải phân loại cảm xúc chính xác.'
        },
        {
          title: 'Kỹ thuật AI',
          weight: '30%',
          description: 'Feature engineering, model selection và hyperparameter tuning.'
        },
        {
          title: 'Trình bày & giải thích',
          weight: '10%',
          description: 'Giải thích approach, visualize kết quả và insight từ model.'
        }
      ]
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
    startDate: '2021-09-20',
    endDate: '2021-10-25',
    status: ChallengeStatus.ENDED,
    isFeatured: false,
    overviewContent: {
      tagline: 'Sasuke #67 - Nâng cao kỹ năng thuật toán tối ưu',
      summary:
        'Các bài toán xoay quanh chủ đề dynamic programming, đồ thị trọng số lớn và tối ưu hóa truy vấn online.',
      evaluationCriteria: [
        {
          title: 'Độ chính xác',
          weight: '50%',
          description: 'Pass tất cả test cases, xử lý đúng edge cases và corner cases.'
        },
        {
          title: 'Độ phức tạp thuật toán',
          weight: '40%',
          description: 'Time complexity tối ưu, không bị TLE (Time Limit Exceeded) trên test lớn.'
        },
        {
          title: 'Code style',
          weight: '10%',
          description: 'Code dễ đọc, có cấu trúc rõ ràng và comments nếu cần.'
        }
      ]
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
    startDate: '2021-07-01',
    endDate: '2021-07-30',
    status: ChallengeStatus.ENDED,
    isFeatured: false,
    overviewContent: {
      tagline: 'Xây dựng hệ thống gợi ý sản phẩm cho chuỗi bán lẻ toàn quốc',
      summary:
        'Mỗi đội phát triển pipeline ETL, mô hình gợi ý và dashboard KPI nhằm tăng doanh thu giỏ hàng cho.',
      overviewParagraphs: [
        'Bộ dữ liệu chứa giao dịch 6 tháng của 1,2 triệu khách hàng từ 120 cửa hàng.',
        'Yêu cầu xây dựng hai mô-đun: dự đoán sản phẩm mua kèm và cá nhân hóa voucher.'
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
      prizePool: '300.000.000'
    },
    dataResources: {
      datasetDescription: 'Bao gồm giao dịch POS, dữ liệu khách hàng CRM và bảng sản phẩm.',
      datasetFiles: [
        { name: 'transactions.parquet', description: 'Giao dịch tổng sản phẩm (Parquet).' },
        { name: 'customers.csv', description: 'Thông tin khách hàng giả lập.' },
        { name: 'products.csv', description: 'Danh mục sản phẩm chuẩn hóa.' }
      ]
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
    const challengeEvaluationCriterionRepository = manager.getRepository(ChallengeEvaluationCriterion)
    const challengeDataFileRepository = manager.getRepository(ChallengeDataFile)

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
          awards: fullOverview.awards,
          host: fullOverview.host,
          prizePool: fullOverview.prizePool,
          startDate: fullOverview.startDate
        })
      )

      // Seed evaluation criteria as separate records
      await challengeEvaluationCriterionRepository.delete({ challengeId: seed.id })
      if (fullOverview.evaluationCriteria && fullOverview.evaluationCriteria.length > 0) {
        const criteriaEntries = fullOverview.evaluationCriteria.map((criterion, index) =>
          challengeEvaluationCriterionRepository.create({
            challengeId: seed.id,
            title: criterion.title,
            description: criterion.description,
            weight: criterion.weight ?? null,
            maxScore: 100,
            displayOrder: index
          })
        )
        await challengeEvaluationCriterionRepository.save(criteriaEntries)
      }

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
          banner: fullDataResources.banner ?? null,
          actions: fullDataResources.actions ?? null
        })
      )

      // Seed data files as separate records
      await challengeDataFileRepository.delete({ challengeId: seed.id })
      if (fullDataResources.datasetFiles && fullDataResources.datasetFiles.length > 0) {
        const dataFileEntries = fullDataResources.datasetFiles.map((file, index) =>
          challengeDataFileRepository.create({
            challengeId: seed.id,
            fileName: file.name,
            filePath: file.filePath || `https://example.com/files/${file.name}`,
            description: file.description || null,
            fileSize: file.fileSize || null,
            fileType: file.fileType || null,
            displayOrder: index
          })
        )
        await challengeDataFileRepository.save(dataFileEntries)
      }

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





