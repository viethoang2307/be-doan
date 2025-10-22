import { ChallengeRules } from '@/models/entity/challengeRules.entity'
import { getChallengeRulesRepository } from '@/repository/repository'
import { QueryFailedError } from 'typeorm'

export interface ChallengeRulesDto {
  summary: string | null
  reportNotice: ChallengeRules['reportNotice'] | null
  participationRules: string[]
  ethics: string[]
  commitments: Array<{ title: string; description: string }>
  compliance: ChallengeRules['compliance'] | null
  faq: ChallengeRules['faq'] | null
  resources: ChallengeRules['resources'] | null
  version: string | null
  lastReviewed: string | null
}

const FALLBACK_RULES: Record<string, ChallengeRulesDto> = {
  'private-ml-sprint': {
    summary: 'Đảm bảo mọi đội chơi tuân thủ đúng điều lệ để giữ sân chơi công bằng, minh bạch và an toàn.',
    reportNotice: {
      title: 'Report vi phạm',
      description: 'Nếu phát hiện hành vi bất thường, hãy báo cáo ngay để ban tổ chức xử lý kịp thời.',
      actionLabel: 'Gửi báo cáo',
      contactEmail: 'compliance@ai-lab.vn'
    },
    participationRules: [
      'Mỗi đội tối đa 3 thành viên, phải đăng ký và xác minh danh tính trước hạn chót.',
      'Mỗi ngày được nộp tối đa 5 lần, hệ thống ghi nhận điểm cao nhất.',
      'Không chia sẻ dữ liệu test hoặc sử dụng dữ liệu vi phạm bản quyền.',
      'Notebook đoạt giải phải công khai trong vòng 48 giờ sau công bố kết quả.'
    ],
    ethics: [
      'Tôn trọng quyền sở hữu trí tuệ và trích dẫn nguồn rõ ràng.',
      'Không tấn công hệ thống hoặc can thiệp bảng xếp hạng.',
      'Ban tổ chức có quyền yêu cầu tái hiện kết quả bất cứ lúc nào.',
      'Vi phạm sẽ bị hủy kết quả và cấm tham gia các mùa tiếp theo.'
    ],
    commitments: [
      {
        title: 'Cam kết của đội thi',
        description: 'Tham gia cuộc thi đồng nghĩa với việc bạn đồng ý tuân thủ mọi điều lệ của host.'
      },
      {
        title: 'Tôn trọng quyết định host',
        description: 'Mọi tranh chấp đều dựa trên luật thi đã công bố và kết quả thẩm định của ban tổ chức.'
      }
    ],
    compliance: {
      checks: [
        {
          title: 'Xác minh danh tính',
          description: 'Mỗi thành viên cần hoàn tất xác minh tài khoản nội bộ trước khi truy cập dữ liệu private.',
          responsible: 'Ban điều phối sprint'
        },
        {
          title: 'Kiểm tra notebook',
          description: 'Notebook lọt top 10 sẽ được review reproducibility bởi AI Ops trong vòng 24 giờ.',
          responsible: 'AI Ops Team'
        },
        {
          title: 'Kiểm soát dữ liệu',
          description: 'Log truy cập S3 và Kubeflow được giám sát để phát hiện hành vi tải xuống bất thường.',
          responsible: 'Security Guild'
        }
      ],
      penalties: [
        {
          level: 'Cảnh cáo',
          description: 'Vi phạm nhẹ sẽ bị trừ 10% tổng điểm và phải công khai khắc phục.',
          appliesTo: 'Thiếu tài liệu tái hiện, mô tả kết quả không chính xác'
        },
        {
          level: 'Loại khỏi sprint',
          description: 'Chia sẻ dữ liệu private hoặc tấn công hệ thống sẽ bị loại ngay lập tức.',
          appliesTo: 'Rò rỉ dữ liệu, phá hoại cơ sở hạ tầng chấm điểm'
        }
      ],
      escalation: {
        contact: 'compliance@ai-lab.vn',
        sla: 'Phản hồi trong vòng 8 giờ làm việc'
      }
    },
    faq: [
      {
        question: 'Có thể sử dụng mô hình pre-trained nội bộ không?',
        answer:
          'Được phép nếu mô hình nằm trong danh sách được host phê duyệt và ghi rõ nguồn trong notebook.'
      },
      {
        question: 'Khi nào bảng xếp hạng bị khóa?',
        answer: 'Bảng xếp hạng public khóa vào 23:59 ngày 25/05, sau đó chỉ nhận submission final.'
      },
      {
        question: 'Đội thi có thể xin thêm quota GPU?',
        answer: 'Gửi yêu cầu qua kênh #ml-sprint-helpdesk trên Slack, AI Ops sẽ phản hồi trong 4 giờ.'
      }
    ],
    resources: [
      {
        label: 'Quy định bảo mật nội bộ',
        href: 'https://internal.ai-lab.vn/policies/security'
      },
      {
        label: 'Biểu mẫu báo cáo sự cố',
        href: 'https://forms.gle/report-ml-sprint'
      },
      {
        label: 'Checklist submission cuối',
        href: 'https://internal.ai-lab.vn/ml-sprint/checklist'
      }
    ],
    version: 'v2025.04',
    lastReviewed: '2025-04-18'
  }
}

const mapEntityToDto = (rules: ChallengeRules): ChallengeRulesDto => ({
  summary: rules.summary ?? null,
  reportNotice: rules.reportNotice ?? null,
  participationRules: rules.participationRules ?? [],
  ethics: rules.ethics ?? [],
  commitments: rules.commitments ?? [],
  compliance: rules.compliance ?? null,
  faq: rules.faq ?? null,
  resources: rules.resources ?? null,
  version: rules.version ?? null,
  lastReviewed: rules.lastReviewed ?? null
})

export class ChallengeRulesService {
  public async getRules(challengeId: string): Promise<ChallengeRulesDto | null> {
    const repository = getChallengeRulesRepository()
    try {
      const rules = await repository.findOne({ where: { challengeId } })
      if (rules) {
        return mapEntityToDto(rules)
      }
      return FALLBACK_RULES[challengeId] ?? null
    } catch (error) {
      if (error instanceof QueryFailedError && (error.driverError as { code?: string })?.code === '42P01') {
        return FALLBACK_RULES[challengeId] ?? null
      }
      throw error
    }
  }
}
