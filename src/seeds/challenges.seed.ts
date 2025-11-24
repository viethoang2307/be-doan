import {
  Challenge,
  ChallengeDataResources,
  ChallengeOverviewContent,
  ChallengeStatus
} from '@/models/entity/challenge.entity'
import { ChallengeLeaderboardEntry } from '@/models/entity/challengeLeaderboard.entity'
import { ChallengeData } from '@/models/entity/challengeData.entity'
import { ChallengeOverview } from '@/models/entity/challengeOverview.entity'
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
  overviewContent?: Partial<ChallengeOverviewContent>
  dataResources?: Partial<ChallengeDataResources>
  rule?: string
  leaderboard?: Array<{
    displayName: string
    avatarUrl?: string
    rank: number
    score?: string | null
    entries?: number | null
    lastSubmission?: string | null
    joined?: string | null
  }>
}

const DEFAULT_OVERVIEW_CONTENT: ChallengeOverviewContent = {
  tagline: 'Khám phá phòng thí nghiệm dữ liệu chuyên sâu',
  summary:
    'Các thử thách được thiết kế theo tình huống thực tế, giúp đội thi xây dựng pipeline hoàn chỉnh từ thu thập dữ liệu đến tối ưu mô hình.',
  overviewParagraphs: 'Ban tổ chức cung cấp dữ liệu chuẩn hóa cùng hướng dẫn chi tiết cho từng vòng thi.\n\nTất cả bài nộp được chấm tự động và phản hồi ngay để đội thi cải thiện chiến lược.',
  descriptionParagraphs: 'Mỗi vòng thi tập trung vào một kỹ năng cốt lõi ở môi trường dữ liệu thực tế.\n\nĐội thi được phép nộp nhiều lần và theo dõi tiến độ trên bảng xếp hạng trực tiếp.',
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
  startDate: overrides.startDate ?? DEFAULT_OVERVIEW_CONTENT.startDate
})

const DEFAULT_DATA_RESOURCES: ChallengeDataResources = {
  datasetDescription:
    'Bộ dữ liệu gồm tập huấn luyện, tập kiểm tra và tài liệu mô tả, phục vụ việc xây dựng mô hình và dashboard.',
  dataFields: [
    { name: 'id', description: 'Định danh mẫu.' },
    { name: 'feature_*', description: 'Các đặc trưng đầu vào sau tiền xử lý.' },
    { name: 'target', description: 'Trường mục tiêu (chỉ có ở train).' }
  ]
}



const DEFAULT_RULE = `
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

const withDataResourcesDefaults = (
  overrides: Partial<ChallengeDataResources> = {}
): ChallengeDataResources => ({
  ...DEFAULT_DATA_RESOURCES,
  ...overrides,
  datasetDescription: overrides.datasetDescription ?? DEFAULT_DATA_RESOURCES.datasetDescription,
  dataFields: overrides.dataFields ?? DEFAULT_DATA_RESOURCES.dataFields,
  dataExplorerFiles: overrides.dataExplorerFiles ?? DEFAULT_DATA_RESOURCES.dataExplorerFiles,
  summary: overrides.summary ?? DEFAULT_DATA_RESOURCES.summary,
  metadata: overrides.metadata ?? DEFAULT_DATA_RESOURCES.metadata,
  banner: overrides.banner ? { ...DEFAULT_DATA_RESOURCES.banner, ...overrides.banner } : DEFAULT_DATA_RESOURCES.banner,
  actions: overrides.actions
    ? { ...DEFAULT_DATA_RESOURCES.actions, ...overrides.actions }
    : DEFAULT_DATA_RESOURCES.actions
})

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
    overviewContent: {
      tagline: 'Chung kết lập trình tuổi trẻ - bứt phá tương lai công nghệ',
      summary:
        'Top 20 đội xuất sắc toàn quốc hội tụ tại TP.HCM để hoàn thiện sản phẩm giải quyết bài toán giáo dục số thực tế do ban tổ chức đưa ra.',
      overviewParagraphs: 'Chủ đề năm 2025 tập trung vào xây dựng trợ lý học tập ứng dụng AI giúp cá nhân hóa lộ trình ôn luyện.\n\nCác đội thi có 36 giờ onsite để hoàn thành sản phẩm, chuẩn bị báo cáo và thuyết trình trước hội đồng doanh nghiệp.',
      descriptionParagraphs: 'Ngày 1: Ban tổ chức briefing đề bài chi tiết, cung cấp bộ API giáo dục và yêu cầu tích hợp.\n\nNgày 2: Các đội hoàn thiện mô hình khuyến nghị, viết tài liệu triển khai và chuẩn bị demo.\n\nNgày 3: Thuyết trình chung kết, demo trực tiếp và trả lời phản biện từ hội đồng chuyên gia.',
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
      startDate: '2025-06-01',
    },
    dataResources: {
      datasetDescription: 'Gồm dữ liệu hành vi học tập giờ lên lớp (CSV), bộ câu hỏi chuẩn hóa và API mô phỏng trường học.',
      dataFields: [
        { name: 'student_id', description: 'Định danh học sinh' },
        { name: 'topic_mastery', description: 'Điểm thành thạo theo từng chủ đề' },
        { name: 'content_difficulty', description: 'Mức độ khó của nội dung (1-5)' }
      ]
    },
    rule: `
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
    overviewContent: {
      tagline: 'Vòng đua bắt phá - tối ưu giải pháp dữ liệu đô thị',
      summary:
        'Các đội được cung cấp bộ dữ liệu giao thông, môi trường và dân cư để xây dựng dashboard để bảo vệ đề xuất tối ưu vận hành.',
      overviewParagraphs: 'Bài toán chính: dự đoán lưu lượng giao thông theo giờ và đề xuất phân luồng thông minh dựa trên dữ liệu cảm biến.\n\nCác đội cần kết hợp mô hình học máy với trực quan hóa để hội đồng có thể ra quyết định nhanh.',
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
    overviewContent: {
      tagline: 'Sprint 14 ngày để tối ưu hóa pipeline phát hiện lỗi',
      summary:
        'Ba đội đa chức năng được sắp xếp để triển khai hệ thống phát hiện lỗi PCB duy trì độ chính xác 97% với thời gian suy luận dưới 60 ms.',
      overviewParagraphs: 'Sprint được cấu trúc thành ba luồng công việc: sẵn sàng chú thích, thử nghiệm mô hình và bàn giao triển khai.\n\nCác điểm kiểm tra hàng ngày và biểu đồ burn-down giúp mỗi đội có trách nhiệm và giải quyết phụ thuộc nhanh chóng.',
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
      startDate: '2025-04-20',
    },
    dataResources: {
      datasetDescription:
        'Bộ dữ liệu camera công nghiệp nội bộ ở độ phân giải 4K được chia thành train/val/test với tỷ lệ lỗi được cố ý làm lệch.'
    },
    rule: `
<p>Tuân theo chính sách NDA nội bộ và quy trình xử lý dữ liệu nhạy cảm.</p>

<h3>Quy định tham gia</h3>
<ul>
  <li>Không sao chép bộ dữ liệu nội bộ ra ngoài mạng được bảo vệ.</li>
  <li>Mã nguồn phải được giữ trong nhóm GitLab của công ty.</li>
  <li>Nhật ký suy luận phải được lưu giữ để hỗ trợ kiểm toán và truy vết.</li>
</ul>
      `.trim(),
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
    ]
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
    rule: `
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
      `.trim(),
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
    overviewContent: {
      tagline: 'Khởi động đường đua - củng cố nền tảng thuật toán & dữ liệu',
      summary:
        'Vòng chạy đà kéo dài 10 tuần giúp đội thi làm quen với format cuộc thi, từ bài toán warm-up đến miniproject phân tích dữ liệu.',
      overviewParagraphs: 'Mỗi tuần phát hành 2 bài thuật toán và 1 thử thách phân tích dữ liệu nhỏ.\n\nCác đội tích điểm liên tục để tích lũy lợi thế trước khi bước vào vòng bắt phá.',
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
    overviewContent: {
      tagline: 'Xây dựng hệ thống gợi ý sản phẩm cho chuỗi bán lẻ toàn quốc',
      summary:
        'Mỗi đội phát triển pipeline ETL, mô hình gợi ý và dashboard KPI nhằm tăng doanh thu giỏ hàng cho.',
      overviewParagraphs: 'Bộ dữ liệu chứa giao dịch 6 tháng của 1,2 triệu khách hàng từ 120 cửa hàng.\n\nYêu cầu xây dựng hai mô-đun: dự đoán sản phẩm mua kèm và cá nhân hóa voucher.',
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
      ]
    },
    dataResources: {
      datasetDescription: 'Bao gồm giao dịch POS, dữ liệu khách hàng CRM và bảng sản phẩm.'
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
    const overviewRepository = manager.getRepository(ChallengeOverview)
    const dataRepository = manager.getRepository(ChallengeData)
    const challengeEvaluationCriterionRepository = manager.getRepository(ChallengeEvaluationCriterion)
    const challengeDataFileRepository = manager.getRepository(ChallengeDataFile)

    for (const seed of challenges) {
      const {
        overviewContent,
        dataResources,
        rule,
        leaderboard = [],
        ...challengeProps
      } = seed

      const fullOverview = withOverviewDefaults(overviewContent)
      const fullDataResources = withDataResourcesDefaults(dataResources)

      await challengeRepository.save(
        challengeRepository.create({
          ...challengeProps,
          rule: rule ?? DEFAULT_RULE
        })
      )

      await leaderboardRepository.delete({ challengeId: seed.id })

      if (leaderboard.length > 0) {
        const entries = leaderboard.map((entry, index) =>
          leaderboardRepository.create({
            challengeId: seed.id,
            createdBy: index + 1, // Use sequential user IDs for seed data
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
          summary: fullOverview.summary,
          overviewParagraphs: fullOverview.overviewParagraphs || '',
          descriptionParagraphs: fullOverview.descriptionParagraphs || '',
          firstAward: fullOverview.awards.first,
          secondAward: fullOverview.awards.second,
          thirdAward: fullOverview.awards.third,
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
          dataFields: fullDataResources.dataFields ?? [],
          dataExplorerFiles: fullDataResources.dataExplorerFiles ?? [],
          summary: fullDataResources.summary ?? [],
          metadata: fullDataResources.metadata ?? [],
          banner: fullDataResources.banner ?? null,
          actions: fullDataResources.actions ?? null
        })
      )

    }
  })
}





