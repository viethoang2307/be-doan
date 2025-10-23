\c appdb;

BEGIN;

-- Clean up existing objects when re-running the script locally
DROP TABLE IF EXISTS challenge_submission CASCADE;
DROP TABLE IF EXISTS challenge_discussion_topic CASCADE;
DROP TABLE IF EXISTS challenge_rules CASCADE;
DROP TABLE IF EXISTS challenge_leaderboard_team CASCADE;
DROP TABLE IF EXISTS challenge_model CASCADE;
DROP TABLE IF EXISTS challenge_data CASCADE;
DROP TABLE IF EXISTS challenge_overview CASCADE;
DROP TABLE IF EXISTS challenge_leaderboard CASCADE;
DROP TABLE IF EXISTS challenge_notebook CASCADE;
DROP TABLE IF EXISTS challenge CASCADE;
DROP TYPE IF EXISTS challenge_status CASCADE;

-- Dedicated enum for challenge status
CREATE TYPE challenge_status AS ENUM ('ongoing', 'upcoming', 'ended');

-- Main challenge catalog
CREATE TABLE challenge (
    id VARCHAR(120) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    organizer VARCHAR(255) NOT NULL,
    phase VARCHAR(255),
    banner_image TEXT,
    logo TEXT,
    tags TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    participants_count INTEGER NOT NULL DEFAULT 0 CHECK (participants_count >= 0),
    start_date DATE,
    end_date DATE,
    status challenge_status NOT NULL,
    is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    overview_content JSONB,
    data_resources JSONB,
    rules_content JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Leaderboard entries per challenge
CREATE TABLE challenge_leaderboard (
    id SERIAL PRIMARY KEY,
    challenge_id VARCHAR(120) NOT NULL REFERENCES challenge(id) ON DELETE CASCADE,
    display_name VARCHAR(255) NOT NULL,
    avatar_url TEXT,
    rank SMALLINT NOT NULL CHECK (rank BETWEEN 1 AND 3),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE challenge_leaderboard_team (
    id SERIAL PRIMARY KEY,
    challenge_id VARCHAR(120) NOT NULL REFERENCES challenge(id) ON DELETE CASCADE,
    team_name VARCHAR(255) NOT NULL,
    team_avatar_url TEXT,
    members JSONB NOT NULL DEFAULT '[]'::jsonb,
    rank SMALLINT NOT NULL CHECK (rank > 0),
    score TEXT NOT NULL,
    entries INTEGER NOT NULL DEFAULT 0 CHECK (entries >= 0),
    last_submission TEXT,
    joined TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE challenge_rules (
    challenge_id VARCHAR(120) PRIMARY KEY REFERENCES challenge(id) ON DELETE CASCADE,
    summary TEXT,
    report_notice JSONB,
    participation_rules JSONB NOT NULL DEFAULT '[]'::jsonb,
    ethics JSONB NOT NULL DEFAULT '[]'::jsonb,
    commitments JSONB NOT NULL DEFAULT '[]'::jsonb,
    compliance JSONB,
    faq JSONB,
    resources JSONB,
    version TEXT,
    last_reviewed TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE challenge_overview (
    challenge_id VARCHAR(120) PRIMARY KEY REFERENCES challenge(id) ON DELETE CASCADE,
    tagline TEXT NOT NULL,
    summary TEXT NOT NULL,
    overview_paragraphs JSONB NOT NULL DEFAULT '[]'::jsonb,
    description_paragraphs JSONB NOT NULL DEFAULT '[]'::jsonb,
    evaluation_criteria JSONB NOT NULL DEFAULT '[]'::jsonb,
    timeline JSONB NOT NULL DEFAULT '[]'::jsonb,
    code_requirements JSONB NOT NULL DEFAULT '[]'::jsonb,
    awards JSONB NOT NULL DEFAULT '[]'::jsonb,
    metrics JSONB NOT NULL DEFAULT '[]'::jsonb,
    verification JSONB,
    host TEXT,
    prize_pool TEXT,
    start_date TEXT,
    close_date TEXT,
    merger_date TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE challenge_data (
    challenge_id VARCHAR(120) PRIMARY KEY REFERENCES challenge(id) ON DELETE CASCADE,
    dataset_description TEXT,
    dataset_files JSONB NOT NULL DEFAULT '[]'::jsonb,
    data_fields JSONB NOT NULL DEFAULT '[]'::jsonb,
    data_explorer_files JSONB NOT NULL DEFAULT '[]'::jsonb,
    summary JSONB NOT NULL DEFAULT '[]'::jsonb,
    metadata JSONB NOT NULL DEFAULT '[]'::jsonb,
    download_command TEXT,
    banner JSONB,
    actions JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE challenge_code (
    challenge_id VARCHAR(120) PRIMARY KEY REFERENCES challenge(id) ON DELETE CASCADE,
    description TEXT,
    tabs JSONB NOT NULL DEFAULT '[]'::jsonb,
    actions JSONB NOT NULL DEFAULT '[]'::jsonb,
    primary_buttons JSONB,
    modal_title TEXT,
    modal_description TEXT,
    search_placeholder TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE challenge_model (
    challenge_id VARCHAR(120) PRIMARY KEY REFERENCES challenge(id) ON DELETE CASCADE,
    description TEXT,
    search_placeholder TEXT,
    primary_buttons JSONB,
    tabs JSONB NOT NULL DEFAULT '[]'::jsonb,
    actions JSONB NOT NULL DEFAULT '[]'::jsonb,
    modal_title TEXT,
    modal_description TEXT,
    models JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE challenge_discussion_topic (
    id VARCHAR(120) PRIMARY KEY,
    challenge_id VARCHAR(120) NOT NULL REFERENCES challenge(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    author JSONB NOT NULL,
    meta TEXT NOT NULL,
    comment_count INTEGER NOT NULL DEFAULT 0 CHECK (comment_count >= 0),
    votes INTEGER NOT NULL DEFAULT 0 CHECK (votes >= 0),
    pinned BOOLEAN NOT NULL DEFAULT FALSE,
    posted_ago TEXT,
    body JSONB NOT NULL DEFAULT '[]'::jsonb,
    reactions JSONB NOT NULL DEFAULT '[]'::jsonb,
    comments JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE challenge_submission (
    id SERIAL PRIMARY KEY,
    challenge_id VARCHAR(120) NOT NULL REFERENCES challenge(id) ON DELETE CASCADE,
    submission_id VARCHAR(120) NOT NULL UNIQUE,
    title TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('success', 'error')),
    score TEXT,
    description TEXT,
    submitted_at TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Notebooks shared for each challenge
CREATE TABLE challenge_notebook (
    id VARCHAR(120) PRIMARY KEY,
    challenge_id VARCHAR(120) NOT NULL REFERENCES challenge(id) ON DELETE CASCADE,
    detail JSONB NOT NULL,
    input_summary JSONB,
    input_files JSONB,
    input_datasets JSONB,
    input_preview TEXT,
    output_data JSONB,
    logs_data JSONB,
    comments_data JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Helpful indexes
CREATE INDEX idx_challenge_status ON challenge (status);
CREATE INDEX idx_challenge_end_date ON challenge (end_date);
CREATE INDEX idx_challenge_is_featured ON challenge (is_featured) WHERE is_featured = TRUE;
CREATE UNIQUE INDEX idx_challenge_leaderboard_rank ON challenge_leaderboard (challenge_id, rank);
CREATE INDEX idx_challenge_overview_challenge ON challenge_overview (challenge_id);
CREATE INDEX idx_challenge_data_challenge ON challenge_data (challenge_id);
CREATE INDEX idx_challenge_code_challenge ON challenge_code (challenge_id);
CREATE INDEX idx_challenge_model_challenge ON challenge_model (challenge_id);
CREATE INDEX idx_challenge_leaderboard_team_challenge ON challenge_leaderboard_team (challenge_id);
CREATE UNIQUE INDEX idx_challenge_leaderboard_team_rank ON challenge_leaderboard_team (challenge_id, rank);
CREATE INDEX idx_challenge_submission_challenge ON challenge_submission (challenge_id);
CREATE UNIQUE INDEX idx_challenge_submission_submission_id ON challenge_submission (submission_id);
CREATE INDEX idx_challenge_rules_challenge ON challenge_rules (challenge_id);
CREATE INDEX idx_challenge_discussion_challenge ON challenge_discussion_topic (challenge_id);
CREATE INDEX idx_challenge_notebook_challenge ON challenge_notebook (challenge_id);

-- Reuse the common updated_at trigger
CREATE TRIGGER update_challenge_updated_at
    BEFORE UPDATE ON challenge
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_challenge_leaderboard_updated_at
    BEFORE UPDATE ON challenge_leaderboard
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_challenge_overview_updated_at
    BEFORE UPDATE ON challenge_overview
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_challenge_data_updated_at
    BEFORE UPDATE ON challenge_data
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_challenge_code_updated_at
    BEFORE UPDATE ON challenge_code
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_challenge_model_updated_at
    BEFORE UPDATE ON challenge_model
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_challenge_leaderboard_team_updated_at
    BEFORE UPDATE ON challenge_leaderboard_team
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_challenge_submission_updated_at
    BEFORE UPDATE ON challenge_submission
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_challenge_rules_updated_at
    BEFORE UPDATE ON challenge_rules
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_challenge_discussion_updated_at
    BEFORE UPDATE ON challenge_discussion_topic
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Seed data mirrored from the original frontend mocks
WITH config AS (
    SELECT
        $${
  "tagline": "Chinh phục phòng thí nghiệm dữ liệu thực chiến",
  "summary": "Chuỗi thử thách gồm nhiều phòng giúp bạn tăng tốc kỹ năng làm sạch dữ liệu, xây dựng mô hình và tối ưu hóa giải pháp.",
  "overviewParagraphs": [
    "Các phòng được thiết kế mô phỏng tình huống dữ liệu từ doanh nghiệp đến sản phẩm AI.",
    "Hệ thống chấm điểm tự động phản hồi tức thời giúp đội thi điều chỉnh chiến lược."
  ],
  "descriptionParagraphs": [
    "Phòng 1 – Data Cleaning: Làm sạch và tái cấu trúc tập dữ liệu orders_dirty.csv.",
    "Phòng 2 – KPI Analytics: Tính toán chỉ số kinh doanh chuẩn xác và trực quan.",
    "Phòng 3 – Visualization Lab: Xây dựng biểu đồ tương tác thể hiện insight quan trọng.",
    "Phòng 4 – Machine Learning: Huấn luyện mô hình dự đoán đạt ngưỡng tối thiểu hệ thống quy định.",
    "Phòng 5 – Optimization: Tối ưu truy vấn dữ liệu lớn với yêu cầu hiệu năng nghiêm ngặt."
  ],
  "evaluationCriteria": [
    {
      "title": "Hệ thống chấm đa phòng",
      "weight": "Clean 30% · KPI 20% · Viz 10% · ML 30% · Big Data 10%",
      "description": "Điểm được tính theo từng phòng, yêu cầu vượt ngưỡng tối thiểu để mở khóa thử thách tiếp theo."
    },
    {
      "title": "Đánh giá cộng đồng & host",
      "description": "Ban tổ chức kiểm tra manuscript, notebook và báo cáo bảo đảm tính minh bạch."
    }
  ],
  "timeline": [
    {
      "title": "Khởi động & đăng ký",
      "date": "2024-01-15",
      "status": "completed",
      "description": "Công bố đề bài, mở đăng ký và chia sẻ tài liệu khởi động."
    },
    {
      "title": "Giai đoạn tăng tốc",
      "date": "2024-05-10",
      "status": "active",
      "description": "Các đội hoàn thiện pipeline và gửi bản nộp thử nghiệm."
    },
    {
      "title": "Chung kết & trao giải",
      "date": "2024-07-26",
      "status": "upcoming",
      "description": "Khóa hệ thống nộp bài, thẩm định kết quả và công bố bảng xếp hạng cuối."
    }
  ],
  "codeRequirements": [
    "Notebook phải tái hiện được toàn bộ pipeline thường trực.",
    "Tất cả tham số quan trọng cần giải thích rõ ràng trong báo cáo nộp.",
    "Kết quả cuối cùng phải có hướng dẫn nhân bản trong README."
  ],
  "awards": [
    {
      "title": "Giải nhất",
      "prize": "120.000.000₫",
      "description": "Trao cho đội đạt tổng điểm cao nhất và báo cáo đầy đủ."
    },
    {
      "title": "Giải nhì",
      "prize": "80.000.000₫",
      "description": "Dành cho đội có giải pháp ổn định và thời gian xử lý tối ưu."
    },
    {
      "title": "Giải đề xuất sáng tạo",
      "prize": "30.000.000₫",
      "description": "Vinh danh đội có ý tưởng độc đáo, đột phá."
    }
  ],
  "metrics": [
    { "label": "Đội tham gia", "value": "1.200+", "helper": "Số đội đăng ký hợp lệ" },
    { "label": "Bài nộp", "value": "9.500", "helper": "Được chấm bởi host" },
    { "label": "Thời gian trung bình", "value": "02g 15p", "helper": "Pipeline đầy đủ" }
  ],
  "verification": {
    "required": true,
    "message": "Bạn cần hoàn tất xác minh danh tính để xem dữ liệu hạn chế và nộp bài.",
    "cta": "Bắt đầu xác minh"
  },
  "host": "Phòng Thí Nghiệm Dữ Liệu",
  "prizePool": "300.000.000₫",
  "startDate": "2024-01-15",
  "closeDate": "2024-07-26",
  "mergerDate": "2024-07-25"
}$$::jsonb AS overview_content,
        $${
  "datasetDescription": "Bộ dữ liệu bao gồm tập train/test, mô tả trường và submission mẫu giúp bạn khởi động nhanh.",
  "datasetFiles": [
    { "name": "train.csv", "description": "Tập huấn luyện gồm các đặc trưng và giá trị mục tiêu." },
    { "name": "test.csv", "description": "Tập kiểm tra dành cho bước dự đoán cuối cùng." },
    { "name": "data_description.txt", "description": "Giải thích chi tiết từng trường dữ liệu." },
    { "name": "sample_submission.csv", "description": "Ví dụ định dạng file nộp bài." }
  ],
  "dataFields": [
    { "name": "SalePrice", "description": "Giá bán của bất động sản (biến mục tiêu)." },
    { "name": "MSZoning", "description": "Phân loại khu vực quy hoạch." },
    { "name": "LotArea", "description": "Diện tích lô đất (feet vuông)." },
    { "name": "Neighborhood", "description": "Phân khu địa lý trong thành phố." },
    { "name": "OverallQual", "description": "Chất lượng hoàn thiện tổng thể." }
  ],
  "dataExplorerFiles": [
    { "name": "data_description.txt", "type": "TXT", "size": "13.37 kB" },
    { "name": "sample_submission.csv", "type": "CSV", "size": "1.31 kB" },
    { "name": "test.csv", "type": "CSV", "size": "270.56 kB" },
    { "name": "train.csv", "type": "CSV", "size": "671.15 kB" }
  ],
  "summary": [
    { "label": "Files", "value": "4 files" },
    { "label": "Size", "value": "957.39 kB" },
    { "label": "Type", "value": "csv, txt" },
    { "label": "License", "value": "MIT" }
  ],
  "metadata": [
    { "label": "License", "value": "MIT", "href": "https://opensource.org/licenses/MIT" },
    { "label": "Columns", "value": "163 columns" }
  ],
  "downloadCommand": "kaggle competitions download -c house-prices-advanced-regression-techniques",
  "banner": {
    "title": "Competition Rules",
    "description": "Bạn cần đồng ý với điều khoản của cuộc thi để xem toàn bộ dữ liệu và nộp bài.",
    "buttonLabel": "Join the competition"
  },
  "actions": {
    "joinLabel": "Join the competition",
    "downloadAllLabel": "Download All"
  }
}$$::jsonb AS data_resources,
        $${
  "summary": "Đảm bảo mọi đội chơi tuân thủ điều lệ để giữ sân chơi công bằng và minh bạch.",
  "reportNotice": {
    "title": "Report vi phạm",
    "description": "Nếu phát hiện hành vi bất thường, hãy báo cáo ngay để ban tổ chức xử lý kịp thời.",
    "actionLabel": "Gửi báo cáo"
  },
  "participationRules": [
    "Mỗi đội tối đa 3 thành viên, phải đăng ký và xác minh danh tính trước hạn chót.",
    "Mỗi ngày được nộp tối đa 5 lần, hệ thống ghi nhận điểm cao nhất.",
    "Không chia sẻ dữ liệu test hoặc sử dụng dữ liệu vi phạm bản quyền.",
    "Notebook đoạt giải phải công khai trong vòng 48 giờ sau công bố kết quả."
  ],
  "ethics": [
    "Tôn trọng quyền sở hữu trí tuệ và trích dẫn nguồn rõ ràng.",
    "Không tấn công hệ thống hoặc can thiệp bảng xếp hạng.",
    "Ban tổ chức có quyền yêu cầu tái hiện kết quả bất cứ lúc nào.",
    "Vi phạm sẽ bị hủy kết quả và cấm tham gia các mùa tiếp theo."
  ],
  "commitments": [
    { "title": "Cam kết của đội thi", "description": "Tham gia đồng nghĩa với việc bạn đồng ý tuân thủ mọi điều lệ của host." },
    { "title": "Tôn trọng quyết định host", "description": "Mọi tranh chấp đều dựa trên luật thi đã công bố." }
  ]
}$$::jsonb AS rules_content
)
INSERT INTO challenge (id, name, description, organizer, phase, banner_image, logo, tags, participants_count, start_date, end_date, status, is_featured, overview_content, data_resources, rules_content)
SELECT
    v.id,
    v.name,
    v.description,
    v.organizer,
    v.phase,
    v.banner_image,
    v.logo,
    v.tags,
    v.participants_count,
    v.start_date,
    v.end_date,
    v.status,
    v.is_featured,
    config.overview_content,
    config.data_resources,
    config.rules_content
FROM (
    VALUES
        ('lap-trinh-tre-2025-final', 'Lập Trình Trẻ', 'Các thí sinh sẽ hoàn thành các bài tập do ban tổ chức đưa ra, rèn luyện tư duy sáng tạo và kỹ năng lập trình.', 'Phòng Thí Nghiệm Dữ Liệu', 'Vòng 3 - Chung kết - Khối THCS', 'https://images.unsplash.com/photo-1545239351-1141bd82e8a6?auto=format&fit=crop&w=1600&q=80', 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=96&q=80', ARRAY['C++', 'Python', 'Java'], 342, DATE '2025-06-01', DATE '2025-07-26', 'ended', TRUE),
        ('duong-dua-2025-vong-bu-pha', 'ĐƯỜNG ĐUA LẬP TRÌNH 2024-2025 - Vòng Bứt Phá', 'Các thí sinh sẽ hoàn thành các bài tập mà ban tổ chức đưa ra, từ đó rèn luyện tư duy sáng tạo và kỹ năng lập trình.', 'Phòng Thí Nghiệm Dữ Liệu', 'Vòng 2 - Bứt phá', 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1523475472560-d2df97ec485c?auto=format&fit=crop&w=96&q=80', ARRAY['C++', 'Python', 'Java'], 342, DATE '2025-02-01', DATE '2025-04-13', 'ended', FALSE),
        ('private-ml-sprint', 'PRIVATE - AI LAB SPRINT 2025', 'Cuộc thi nội bộ nhằm đánh giá kỹ năng xây dựng mô hình AI của nhóm nghiên cứu, gồm ba vòng thi trong hai tuần.', 'AI Lab', 'Sprint mùa xuân 2025', 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1581091870622-3401b4f9c71b?auto=format&fit=crop&w=96&q=80', ARRAY['Private', 'Machine Learning', 'Vision'], 24, DATE '2025-04-20', DATE '2025-05-18', 'ongoing', FALSE),
        ('private-security-hackathon', 'PRIVATE - SECURITY HACKATHON 2024', 'Hackathon nội bộ về bảo mật hệ thống, tập trung vào phân tích lỗ hổng và thực hành vá lỗi trong thời gian thực.', 'Security Guild', 'Hackathon quý 4', 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=96&q=80', ARRAY['Private', 'Security', 'DevSecOps'], 48, DATE '2024-11-01', DATE '2024-12-12', 'upcoming', FALSE),
        ('duong-dua-2025-vong-chay-da', 'ĐƯỜNG ĐUA LẬP TRÌNH 2024-2025 - Vòng Chạy Đà', 'Các thí sinh sẽ hoàn thành các bài tập mà ban tổ chức đưa ra, từ đó rèn luyện tư duy sáng tạo và kỹ năng lập trình.', 'Phòng Thí Nghiệm Dữ Liệu', 'Vòng 1 - Khởi động', 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1516116216624-53e697fedbea?auto=format&fit=crop&w=96&q=80', ARRAY['Python', 'Java', 'C++'], 1170, DATE '2024-11-01', DATE '2025-02-23', 'ended', FALSE),
        ('codewar-week-4', 'CODEWAR MID SCHOOL EDITION - Tuần 4', 'Bảng đấu tuần #4 CODEWAR - Cuộc thi lập trình dành cho học sinh THCS.', 'Phòng Thí Nghiệm Dữ Liệu', 'Tuần 4', 'https://images.unsplash.com/photo-1587620931276-d97f4253cdee?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=96&q=80', ARRAY['Python', 'Algorithm', 'Game'], 222, DATE '2024-03-10', DATE '2024-04-14', 'ended', FALSE),
        ('codewar-week-3', 'CODEWAR MID SCHOOL EDITION - Tuần 3', 'Bảng đấu tuần #3 CODEWAR - Cuộc thi lập trình dành cho học sinh THCS.', 'Phòng Thí Nghiệm Dữ Liệu', 'Tuần 3', 'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1545239351-1141bd82e8a6?auto=format&fit=crop&w=96&q=80', ARRAY['Python', 'JavaScript', 'AI'], 219, DATE '2024-02-15', DATE '2024-04-07', 'ended', FALSE),
        ('sasuke-codewar-67', 'SASUKE CODEWAR #67', 'Cuộc thi lập trình hàng tuần dành cho người yêu thích lập trình tại Phòng Thí Nghiệm Dữ Liệu.', 'Phòng Thí Nghiệm Dữ Liệu', 'Tuần 67', 'https://images.unsplash.com/photo-1517430816045-df4b7de11d1d?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1534308143481-c55f00be8bd7?auto=format&fit=crop&w=96&q=80', ARRAY['Sasuke', 'Java', 'Python'], 132, DATE '2021-09-20', DATE '2021-10-25', 'ended', FALSE),
        ('code-challenger-july-2021', 'CODE CHALLENGER JULY 2021', 'Cuộc thi lập trình dành cho người yêu thích lập trình tại Phòng Thí Nghiệm Dữ Liệu.', 'Phòng Thí Nghiệm Dữ Liệu', 'Tháng 7/2021', 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=96&q=80', ARRAY['Challenger', 'Code', 'C#', 'C++', 'Java', 'Python'], 856, DATE '2021-07-01', DATE '2021-07-30', 'ended', FALSE)
) AS v(id, name, description, organizer, phase, banner_image, logo, tags, participants_count, start_date, end_date, status, is_featured)
CROSS JOIN config;

INSERT INTO challenge_overview (
    challenge_id,
    tagline,
    summary,
    overview_paragraphs,
    description_paragraphs,
    evaluation_criteria,
    timeline,
    code_requirements,
    awards,
    metrics,
    verification,
    host,
    prize_pool,
    start_date,
    close_date,
    merger_date
)
SELECT
    id,
    overview_content->>'tagline',
    overview_content->>'summary',
    overview_content->'overviewParagraphs',
    overview_content->'descriptionParagraphs',
    overview_content->'evaluationCriteria',
    overview_content->'timeline',
    overview_content->'codeRequirements',
    overview_content->'awards',
    overview_content->'metrics',
    overview_content->'verification',
    overview_content->>'host',
    overview_content->>'prizePool',
    overview_content->>'startDate',
    overview_content->>'closeDate',
    overview_content->>'mergerDate'
FROM challenge
ON CONFLICT (challenge_id) DO UPDATE SET
    tagline = EXCLUDED.tagline,
    summary = EXCLUDED.summary,
    overview_paragraphs = EXCLUDED.overview_paragraphs,
    description_paragraphs = EXCLUDED.description_paragraphs,
    evaluation_criteria = EXCLUDED.evaluation_criteria,
    timeline = EXCLUDED.timeline,
    code_requirements = EXCLUDED.code_requirements,
    awards = EXCLUDED.awards,
    metrics = EXCLUDED.metrics,
    verification = EXCLUDED.verification,
    host = EXCLUDED.host,
    prize_pool = EXCLUDED.prize_pool,
    start_date = EXCLUDED.start_date,
    close_date = EXCLUDED.close_date,
    merger_date = EXCLUDED.merger_date,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO challenge_data (
    challenge_id,
    dataset_description,
    dataset_files,
    data_fields,
    data_explorer_files,
    summary,
    metadata,
    download_command,
    banner,
    actions
)
SELECT
    id,
    data_resources->>'datasetDescription',
    COALESCE(data_resources->'datasetFiles', '[]'::jsonb),
    COALESCE(data_resources->'dataFields', '[]'::jsonb),
    COALESCE(data_resources->'dataExplorerFiles', '[]'::jsonb),
    COALESCE(data_resources->'summary', '[]'::jsonb),
    COALESCE(data_resources->'metadata', '[]'::jsonb),
    data_resources->>'downloadCommand',
    data_resources->'banner',
    data_resources->'actions'
FROM challenge
ON CONFLICT (challenge_id) DO UPDATE SET
    dataset_description = EXCLUDED.dataset_description,
    dataset_files = EXCLUDED.dataset_files,
    data_fields = EXCLUDED.data_fields,
    data_explorer_files = EXCLUDED.data_explorer_files,
    summary = EXCLUDED.summary,
    metadata = EXCLUDED.metadata,
    download_command = EXCLUDED.download_command,
    banner = EXCLUDED.banner,
    actions = EXCLUDED.actions,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO challenge_rules (
    challenge_id,
    summary,
    report_notice,
    participation_rules,
    ethics,
    commitments,
    compliance,
    faq,
    resources,
    version,
    last_reviewed
)
SELECT
    id,
    rules_content->>'summary',
    rules_content->'reportNotice',
    COALESCE(rules_content->'participationRules', '[]'::jsonb),
    COALESCE(rules_content->'ethics', '[]'::jsonb),
    COALESCE(rules_content->'commitments', '[]'::jsonb),
    NULL::jsonb,
    NULL::jsonb,
    NULL::jsonb,
    NULL::text,
    NULL::text
FROM challenge
WHERE rules_content IS NOT NULL
ON CONFLICT (challenge_id) DO UPDATE SET
    summary = EXCLUDED.summary,
    report_notice = EXCLUDED.report_notice,
    participation_rules = EXCLUDED.participation_rules,
    ethics = EXCLUDED.ethics,
    commitments = EXCLUDED.commitments,
    compliance = EXCLUDED.compliance,
    faq = EXCLUDED.faq,
    resources = EXCLUDED.resources,
    version = EXCLUDED.version,
    last_reviewed = EXCLUDED.last_reviewed,
    updated_at = CURRENT_TIMESTAMP;

UPDATE challenge_rules
SET
    compliance = $${
      "checks": [
        {
          "title": "Xác minh danh tính",
          "description": "Mỗi thành viên cần hoàn tất xác minh tài khoản nội bộ trước khi truy cập dữ liệu private.",
          "responsible": "Ban điều phối sprint"
        },
        {
          "title": "Kiểm tra notebook",
          "description": "Notebook lọt top 10 sẽ được review reproducibility bởi AI Ops trong vòng 24 giờ.",
          "responsible": "AI Ops Team"
        },
        {
          "title": "Kiểm soát dữ liệu",
          "description": "Log truy cập S3 và Kubeflow được giám sát để phát hiện hành vi tải xuống bất thường.",
          "responsible": "Security Guild"
        }
      ],
      "penalties": [
        {
          "level": "Cảnh cáo",
          "description": "Vi phạm nhẹ sẽ bị trừ 10% tổng điểm và phải công khai khắc phục.",
          "appliesTo": "Thiếu tài liệu tái hiện, mô tả kết quả không chính xác"
        },
        {
          "level": "Loại khỏi sprint",
          "description": "Chia sẻ dữ liệu private hoặc tấn công hệ thống sẽ bị loại ngay lập tức.",
          "appliesTo": "Rò rỉ dữ liệu, phá hoại cơ sở hạ tầng chấm điểm"
        }
      ],
      "escalation": {
        "contact": "compliance@ai-lab.vn",
        "sla": "Phản hồi trong vòng 8 giờ làm việc"
      }
    }$$::jsonb,
    faq = $${[
      {
        "question": "Có thể sử dụng mô hình pre-trained nội bộ không?",
        "answer": "Được phép nếu mô hình nằm trong danh sách được host phê duyệt và ghi rõ nguồn trong notebook."
      },
      {
        "question": "Khi nào bảng xếp hạng bị khóa?",
        "answer": "Bảng xếp hạng public khóa vào 23:59 ngày 25/05, sau đó chỉ nhận submission final."
      },
      {
        "question": "Đội thi có thể xin thêm quota GPU?",
        "answer": "Gửi yêu cầu qua kênh #ml-sprint-helpdesk trên Slack, AI Ops sẽ phản hồi trong 4 giờ."
      }
    ]}$$::jsonb,
    resources = $${[
      {
        "label": "Quy định bảo mật nội bộ",
        "href": "https://internal.ai-lab.vn/policies/security"
      },
      {
        "label": "Biểu mẫu báo cáo sự cố",
        "href": "https://forms.gle/report-ml-sprint"
      },
      {
        "label": "Checklist submission cuối",
        "href": "https://internal.ai-lab.vn/ml-sprint/checklist"
      }
    ]}$$::jsonb,
    version = 'v2025.04',
    last_reviewed = '2025-04-18'
WHERE challenge_id = 'private-ml-sprint';

INSERT INTO challenge_code (
    challenge_id,
    description,
    tabs,
    actions,
    primary_buttons,
    modal_title,
    modal_description,
    search_placeholder
)
SELECT
    id,
    'Khám phá notebook nổi bật của cộng đồng cho thử thách này, sao chép để chỉnh sửa và theo dõi các bài bạn đã lưu.'::text,
    '[{"value":"all","label":"All"},{"value":"yours","label":"Your Work"},{"value":"shared","label":"Shared With You"},{"value":"bookmarks","label":"Bookmarks"}]'::jsonb,
    '[{"type":"copy_edit","label":"Copy and edit in notebooks"},{"type":"download","label":"Download"},{"type":"add_collection","label":"Add to collection"},{"type":"bookmark","label":"Bookmark"}]'::jsonb,
    '{"newNotebook":"+ New Notebook","filters":"Filters"}'::jsonb,
    'Notebook actions',
    'Choose what you want to do với notebook này.',
    'Search notebooks'
FROM challenge
ON CONFLICT (challenge_id) DO UPDATE SET
    description = EXCLUDED.description,
    tabs = EXCLUDED.tabs,
    actions = EXCLUDED.actions,
    primary_buttons = EXCLUDED.primary_buttons,
    modal_title = EXCLUDED.modal_title,
    modal_description = EXCLUDED.modal_description,
    search_placeholder = EXCLUDED.search_placeholder,
    updated_at = CURRENT_TIMESTAMP;

INSERT INTO challenge_model (
    challenge_id,
    description,
    search_placeholder,
    primary_buttons,
    tabs,
    actions,
    modal_title,
    modal_description,
    models
)
SELECT
    id,
    'Khám phá và tái sử dụng các mô hình tốt nhất cho thử thách {challengeName}.'::text,
    'Search models',
    '{"create":"+ Create Model","filters":"Filters"}'::jsonb,
    '[{"value":"all","label":"All"},{"value":"yours","label":"Your Work"},{"value":"shared","label":"Shared With You"}]'::jsonb,
    '[{"type":"new_model","label":"New notebook"},{"type":"download","label":"Download"}]'::jsonb,
    'Model actions',
    'Thao tác với {modelName}.',
    '[]'::jsonb
FROM challenge
ON CONFLICT (challenge_id) DO UPDATE SET
    description = EXCLUDED.description,
    search_placeholder = EXCLUDED.search_placeholder,
    primary_buttons = EXCLUDED.primary_buttons,
    tabs = EXCLUDED.tabs,
    actions = EXCLUDED.actions,
    modal_title = EXCLUDED.modal_title,
    modal_description = EXCLUDED.modal_description,
    models = EXCLUDED.models,
    updated_at = CURRENT_TIMESTAMP;

UPDATE challenge_model
SET
    description = 'Thư viện mô hình nội bộ đã kiểm thử cho sprint {challengeName}.',
    models = '[{"id":"yolov8m-production","name":"YOLOv8m Production","owner":"Vision Squad","framework":"Ultralytics","updatedAt":"Updated 6 hours ago","usage":"42 runs","visibility":["all","shared"],"avatarUrl":"https://i.pravatar.cc/120?img=52","pinned":true},{"id":"tabnet-drift-monitor","name":"TabNet Drift Monitor","owner":"AI Ops Team","framework":"PyTorch Lightning","updatedAt":"Updated 1 day ago","usage":"18 runs","visibility":["all","yours"],"avatarUrl":"https://i.pravatar.cc/120?img=58"},{"id":"ensemble-v3","name":"Ensemble V3 - Vision + Tabular","owner":"Lan Anh","framework":"Hybrid","updatedAt":"Updated 3 hours ago","usage":"11 runs","visibility":"all","avatarUrl":"https://i.pravatar.cc/120?img=70"}]'::jsonb
WHERE challenge_id = 'private-ml-sprint';

INSERT INTO challenge_discussion_topic (
    id,
    challenge_id,
    title,
    author,
    meta,
    comment_count,
    votes,
    pinned,
    posted_ago,
    body,
    reactions,
    comments
)
VALUES
    (
        'official-discord',
        'private-ml-sprint',
        'This Competition has an Official Discord Channel',
        $${"name":"Myles O'Neill","avatarUrl":"https://i.pravatar.cc/120?img=47","roleBadge":"Kaggle Staff"}$$::jsonb,
        'Last comment 2mo ago by Mathis Scaviner',
        178,
        146,
        TRUE,
        'Posted 2 years ago',
        $${[
          {"type":"paragraph","content":"In addition to this competition forum, you can continue the discussion in our official Kaggle Discord Server here: discord.gg/kaggle."},
          {"type":"paragraph","content":"The Discord is a great place to ask getting started questions, chat about the nuances of this competition, and connect with potential teammates. Learn more about Discord at our announcement here. Here are a few things to keep in mind though:"},
          {"type":"heading","content":"1. Discord Competition Channels are Public"},
          {"type":"paragraph","content":"Discord channels for specific competitions are considered 'public' spaces where you are allowed to talk about competition details (it will not count as private sharing)."},
          {"type":"heading","content":"2. Discord Competition Channels are Not Monitored by Staff"},
          {"type":"paragraph","content":"Kaggle Staff and Hosts running competitions will not monitor Discord or be available to answer questions in Discord. Always post important questions in the forums."},
          {"type":"heading","content":"3. Keep the Good Stuff on the Forums"},
          {"type":"paragraph","content":"Please keep important questions, insights, writeups, and other valuable conversation on the Kaggle forums. Discord is intended to be a more casual space to discuss competitions and help each other, we want to keep all the best information on the forums."},
          {"type":"heading","content":"4. Remember to never privately share competition code or data"},
          {"type":"paragraph","content":"Please remember that private sharing of competition code or data is, as always, not permitted. Code sharing must always be done publicly through the Kaggle forums/notebooks."},
          {"type":"paragraph","content":"I hope you'll join us to chat on Discord soon!"}
        ]}$$::jsonb,
        $${[
          {"label":"Thanks","count":5,"emoji":"👏"},
          {"label":"Party","count":8,"emoji":"🎉"},
          {"label":"Cheer","count":6,"emoji":"😊"}
        ]}$$::jsonb,
        $${[
          {
            "id":"mohamed-elseragy",
            "author":{"name":"Mohamed Mahmoud Elseragy","avatarUrl":"https://i.pravatar.cc/120?img=55"},
            "postedAgo":"Posted 4 months ago",
            "content":"That's great!",
            "likes":1
          },
          {
            "id":"he-dong",
            "author":{"name":"He Dong","avatarUrl":"https://i.pravatar.cc/120?img=51"},
            "postedAgo":"Posted 6 months ago",
            "content":"Good information!",
            "likes":3
          },
          {
            "id":"dang-nguyen-le",
            "author":{"name":"Dang Nguyen Le","avatarUrl":"https://i.pravatar.cc/120?img=52"},
            "postedAgo":"Posted 6 months ago",
            "content":"Fascinating!!",
            "likes":1
          },
          {
            "id":"maryam-sharif",
            "author":{"name":"Maryam Sharif","avatarUrl":"https://i.pravatar.cc/120?img=54"},
            "postedAgo":"Posted a year ago",
            "content":"Thank you for setting this up!",
            "likes":5,
            "replies":[
              {
                "id":"xjwukk",
                "author":{"name":"xjwukk","avatarUrl":"https://i.pravatar.cc/120?img=10"},
                "postedAgo":"Posted a year ago",
                "content":"Cool, that's a good job.",
                "likes":0
              }
            ]
          }
        ]}$$::jsonb
    ),
    (
        'public-leaderboard-guide',
        'private-ml-sprint',
        'Getting Started Competitions - 100% Public Leaderboard',
        $${"name":"Will Cukierski","avatarUrl":"https://i.pravatar.cc/120?img=62","roleBadge":"Kaggle Staff"}$$::jsonb,
        'Last comment 5y ago by Abhay Raghuwanshi',
        23,
        618,
        TRUE,
        'Posted 5 years ago',
        $${[
          {"type":"paragraph","content":"We are experimenting with a 100% public leaderboard to help new competitors focus on reproducibility."},
          {"type":"paragraph","content":"Scores on the public leaderboard are final. Make sure your notebooks can be run end-to-end without manual tweaks."},
          {"type":"paragraph","content":"Feel free to share suggestions for improving this format in the replies below."}
        ]}$$::jsonb,
        $${[
          {"label":"Useful","count":12,"emoji":"💡"},
          {"label":"Thanks","count":3,"emoji":"🙏"}
        ]}$$::jsonb,
        $${[
          {
            "id":"abhay-raghuwanshi",
            "author":{"name":"Abhay Raghuwanshi","avatarUrl":"https://i.pravatar.cc/120?img=59"},
            "postedAgo":"Posted 4 years ago",
            "content":"Excited to see this format. Helps keep things transparent.",
            "likes":7
          }
        ]}$$::jsonb
    ),
    (
        'score-012031',
        'private-ml-sprint',
        'Notebook with Score: 0.12031, can further be increased with adding more model, improving outlier clipping to get test...',
        $${"name":"Rohit Kauri","avatarUrl":"https://i.pravatar.cc/120?img=58"}$$::jsonb,
        'Posted 21d ago',
        6,
        0,
        FALSE,
        'Posted 21 days ago',
        $${[
          {"type":"paragraph","content":"Sharing a baseline notebook that reached 0.12031 with heavy feature engineering."},
          {"type":"paragraph","content":"Open to ideas on blending more models or improving outlier handling."}
        ]}$$::jsonb,
        '[]'::jsonb,
        '[]'::jsonb
    ),
    (
        'score-012385',
        'private-ml-sprint',
        'Notebook with Score: 0.12385',
        $${"name":"cozden35","avatarUrl":"https://i.pravatar.cc/120?img=36"}$$::jsonb,
        'Posted 1mo ago',
        2,
        0,
        FALSE,
        'Posted 1 month ago',
        $${[
          {"type":"paragraph","content":"Quick walk-through of my notebook scoring 0.12385. Feedback welcome!"}
        ]}$$::jsonb,
        '[]'::jsonb,
        '[]'::jsonb
    ),
    (
        'beginner-friendly-notebook',
        'private-ml-sprint',
        'Beginner-Friendly House Prices Notebook | EDA + ML Models',
        $${"name":"Garv Sachdeva","avatarUrl":"https://i.pravatar.cc/120?img=14"}$$::jsonb,
        'Posted 1mo ago',
        8,
        2,
        FALSE,
        'Posted 1 month ago',
        $${[
          {"type":"paragraph","content":"This notebook is designed for new joiners. It covers EDA, feature preprocessing, and baseline models."}
        ]}$$::jsonb,
        $${[
          {"label":"Helpful","count":4,"emoji":"🤝"}
        ]}$$::jsonb,
        '[]'::jsonb
    ),
    (
        'near-zero-scores',
        'private-ml-sprint',
        'How do some people have scores nearly 0.000? Is this even possible?',
        $${"name":"cryptic-mortal","avatarUrl":"https://i.pravatar.cc/120?img=66"}$$::jsonb,
        'Last comment 1mo ago by Aasim Ansari',
        12,
        9,
        FALSE,
        'Posted 1 month ago',
        $${[
          {"type":"paragraph","content":"Curious if the extremely low scores on the board are due to leakage or legitimate techniques."}
        ]}$$::jsonb,
        '[]'::jsonb,
        '[]'::jsonb
    ),
    (
        'catboost-0128',
        'private-ml-sprint',
        'Achieved score of 0.128 using CatBoostRegressor. How can I improve further?',
        $${"name":"shivams811","avatarUrl":"https://i.pravatar.cc/120?img=28"}$$::jsonb,
        'Last comment 1mo ago by shivams811',
        4,
        0,
        FALSE,
        'Posted 1 month ago',
        $${[
          {"type":"paragraph","content":"CatBoost with tuned hyperparameters is giving me 0.128. Any tips for squeezing more performance?"}
        ]}$$::jsonb,
        '[]'::jsonb,
        '[]'::jsonb
    ),
    (
        'advanced-stacking-pipelines',
        'private-ml-sprint',
        'Tutorial - Advanced Stacking via Optuna and Customised Pipelines (score: 0.12)',
        $${"name":"felixfaruix","avatarUrl":"https://i.pravatar.cc/120?img=8"}$$::jsonb,
        'Posted 3mo ago',
        5,
        1,
        FALSE,
        'Posted 3 months ago',
        $${[
          {"type":"paragraph","content":"Detailed tutorial covering Optuna search space and stacking ensemble used to reach 0.12."}
        ]}$$::jsonb,
        $${[
          {"label":"Thanks","count":2,"emoji":"👏"}
        ]}$$::jsonb,
        '[]'::jsonb
    ),
    (
        'ml-sprint-intro-thread',
        'private-ml-sprint',
        'Sprint kickoff: share your first impressions and blockers',
        $${"name":"Trang Bui","avatarUrl":"https://i.pravatar.cc/120?img=31","roleBadge":"Host"}$$::jsonb,
        'Pinned 3d ago • Last reply by Vision Squad',
        9,
        21,
        TRUE,
        'Posted 3 days ago',
        $${[
          {"type":"paragraph","content":"Chào cả đội! Đây là luồng thảo luận để mọi người cập nhật tiến độ, các khó khăn gặp phải và đề xuất hỗ trợ."},
          {"type":"heading","content":"Checklist gợi ý"},
          {"type":"paragraph","content":"1. Đã truy cập được dataset nội bộ chưa?\n2. Pipeline hiện tại đang dừng ở bước nào?\n3. Cần mentor hỗ trợ về compute hay modeling?"}
        ]}$$::jsonb,
        $${[
          {"label":"Support","count":6,"emoji":"🤝"},
          {"label":"Coffee","count":3,"emoji":"☕"}
        ]}$$::jsonb,
        $${[
          {
            "id":"vision-squad",
            "author":{"name":"Vision Squad","avatarUrl":"https://i.pravatar.cc/120?img=88","roleBadge":"Team"},
            "postedAgo":"Đăng 8 giờ trước",
            "content":"Pipeline detection đã chạy ổn, nhưng GPU queue hơi chậm. Có thể tăng thêm 2 node không?",
            "likes":4,
            "replies":[
              {
                "id":"ops-lead",
                "author":{"name":"Huu An","avatarUrl":"https://i.pravatar.cc/120?img=45","roleBadge":"Ops Lead"},
                "postedAgo":"Đăng 4 giờ trước",
                "content":"Đã scale lên thêm 1 node, vui lòng thử lại chiều nay nhé!",
                "likes":3
              }
            ]
          },
          {
            "id":"data-guild",
            "author":{"name":"Data Guild","avatarUrl":"https://i.pravatar.cc/120?img=92"},
            "postedAgo":"Đăng 1 ngày trước",
            "content":"Chia sẻ bộ feature store chuẩn hóa cho cả đội tại s3://ai-lab-private/ml-sprint-2025/features.",
            "likes":5
          }
        ]}$$::jsonb
    ),
    (
        'ensemble-vs-single',
        'private-ml-sprint',
        'Bạn đang dùng ensemble hay single model cho vòng submission cuối?',
        $${"name":"Khoa Tran","avatarUrl":"https://i.pravatar.cc/120?img=29"}$$::jsonb,
        'Posted 12h ago',
        3,
        7,
        FALSE,
        'Posted 12 hours ago',
        $${[
          {"type":"paragraph","content":"Team mình cân nhắc giữa việc đẩy một mô hình TabNet tối ưu hay thử stacking với gradient boosting. Mọi người đang theo chiến lược nào?"}
        ]}$$::jsonb,
        $${[
          {"label":"Ensemble FTW","count":2,"emoji":"🧠"}
        ]}$$::jsonb,
        $${[
          {
            "id":"lan-anh",
            "author":{"name":"Lan Anh","avatarUrl":"https://i.pravatar.cc/120?img=70","roleBadge":"Host"},
            "postedAgo":"Đăng 2 giờ trước",
            "content":"Ensemble vẫn cho điểm cao hơn ~0.004. Tuy nhiên nhớ kiểm tra thời gian inference trước khi nộp nhé!",
            "likes":3
          },
          {
            "id":"minh-ng",
            "author":{"name":"Minh Ng","avatarUrl":"https://i.pravatar.cc/120?img=18"},
            "postedAgo":"Đăng 1 giờ trước",
            "content":"Single model + feature store ổn định để tránh rủi ro, tụi mình sẽ merge kết quả nếu còn thời gian.",
            "likes":2
          }
        ]}$$::jsonb
    );

INSERT INTO challenge_leaderboard_team (
    challenge_id,
    team_name,
    team_avatar_url,
    members,
    rank,
    score,
    entries,
    last_submission,
    joined
) VALUES
    (
        'private-ml-sprint',
        'Linear Wizards',
        'https://i.pravatar.cc/180?img=20',
        $${[
          {"name":"Ahmed Awad","avatarUrl":"https://i.pravatar.cc/120?img=20"},
          {"name":"Nina Tran","avatarUrl":"https://i.pravatar.cc/120?img=40"}
        ]}$$::jsonb,
        1,
        '0.00044',
        2,
        'Nộp lần cuối: 2 tháng trước',
        'Tham gia: 3 năm trước'
    ),
    (
        'private-ml-sprint',
        'Rye The Guy',
        'https://i.pravatar.cc/180?img=52',
        $${[
          {"name":"Rye Nguyen","avatarUrl":"https://i.pravatar.cc/120?img=52"}
        ]}$$::jsonb,
        2,
        '0.00046',
        3,
        'Nộp lần cuối: 2 tháng trước',
        'Tham gia: 3 năm trước'
    ),
    (
        'private-ml-sprint',
        'Ilya Mahrooghi',
        'https://i.pravatar.cc/180?img=60',
        $${[
          {"name":"Ilya Mahrooghi","avatarUrl":"https://i.pravatar.cc/120?img=60"}
        ]}$$::jsonb,
        3,
        '0.00048',
        10,
        'Nộp lần cuối: 2 tháng trước',
        'Tham gia: 2 năm trước'
    ),
    (
        'private-ml-sprint',
        'SiataraKoutani',
        'https://i.pravatar.cc/180?img=23',
        $${[
          {"name":"Siatara Koutani","avatarUrl":"https://i.pravatar.cc/120?img=23"}
        ]}$$::jsonb,
        4,
        '0.00051',
        10,
        'Nộp lần cuối: 2 tháng trước',
        'Tham gia: 2 năm trước'
    ),
    (
        'private-ml-sprint',
        'Gradient Boosters',
        'https://i.pravatar.cc/180?img=68',
        $${[
          {"name":"Linh Phan","avatarUrl":"https://i.pravatar.cc/120?img=68"},
          {"name":"Minh Tu","avatarUrl":"https://i.pravatar.cc/120?img=57"}
        ]}$$::jsonb,
        5,
        '0.00055',
        6,
        'Nộp lần cuối: 1 tháng trước',
        'Tham gia: 2 năm trước'
    ),
    (
        'private-ml-sprint',
        'Random Foresters',
        'https://i.pravatar.cc/180?img=35',
        $${[
          {"name":"George Sim","avatarUrl":"https://i.pravatar.cc/120?img=35"}
        ]}$$::jsonb,
        6,
        '0.00057',
        4,
        'Nộp lần cuối: 1 tháng trước',
        'Tham gia: 1 năm trước'
    ),
    (
        'private-ml-sprint',
        'Bayesians United',
        'https://i.pravatar.cc/180?img=77',
        $${[
          {"name":"Trang Pham","avatarUrl":"https://i.pravatar.cc/120?img=77"},
          {"name":"Felix Howard","avatarUrl":"https://i.pravatar.cc/120?img=28"},
          {"name":"Ngọc Lê","avatarUrl":"https://i.pravatar.cc/120?img=18"}
        ]}$$::jsonb,
        7,
        '0.00061',
        9,
        'Nộp lần cuối: 25 ngày trước',
        'Tham gia: 1 năm trước'
    ),
    (
        'private-ml-sprint',
        'Stacked Ensemble',
        'https://i.pravatar.cc/180?img=14',
        $${[
          {"name":"Phúc Hoàng","avatarUrl":"https://i.pravatar.cc/120?img=14"}
        ]}$$::jsonb,
        8,
        '0.00064',
        7,
        'Nộp lần cuối: 3 tuần trước',
        'Tham gia: 8 tháng trước'
    );

-- Example template for adding more discussion topics if you need quick seeds locally:
-- INSERT INTO challenge_discussion_topic (
--     id,
--     challenge_id,
--     title,
--     author,
--     meta,
--     comment_count,
--     votes,
--     pinned,
--     posted_ago,
--     body,
--     reactions,
--     comments
-- )
-- VALUES (
--     'your-topic-id',
--     'your-challenge-id',
--     'Short, descriptive discussion title',
--     $${"name":"Author Name","avatarUrl":"https://i.pravatar.cc/120?img=1"}$$::jsonb,
--     'Posted 2d ago',
--     0,
--     0,
--     FALSE,
--     'Posted 2 days ago',
--     $${[
--       {"type":"paragraph","content":"Opening paragraph or question for the discussion thread."}
--     ]}$$::jsonb,
--     '[]'::jsonb,
--     '[]'::jsonb
-- );
INSERT INTO challenge_leaderboard (challenge_id, display_name, avatar_url, rank)
VALUES
    -- Lập Trình Trẻ
    ('lap-trinh-tre-2025-final', 'leolee', 'https://i.pravatar.cc/100?img=32', 1),
    ('lap-trinh-tre-2025-final', 'happyland', 'https://i.pravatar.cc/100?img=12', 2),
    ('lap-trinh-tre-2025-final', 'binminh01', 'https://i.pravatar.cc/100?img=45', 3),

    -- Đường Đua Lập Trình 2024-2025 - Vòng Bứt Phá
    ('duong-dua-2025-vong-bu-pha', 'leolee', 'https://i.pravatar.cc/100?img=14', 1),
    ('duong-dua-2025-vong-bu-pha', 'happyland', 'https://i.pravatar.cc/100?img=27', 2),
    ('duong-dua-2025-vong-bu-pha', 'binminh01', 'https://i.pravatar.cc/100?img=43', 3),

    -- PRIVATE - AI LAB SPRINT 2025
    ('private-ml-sprint', 'Linear Wizards', 'https://i.pravatar.cc/100?img=20', 1),
    ('private-ml-sprint', 'Rye The Guy', 'https://i.pravatar.cc/100?img=52', 2),
    ('private-ml-sprint', 'Ilya Mahrooghi', 'https://i.pravatar.cc/100?img=60', 3),

    -- PRIVATE - SECURITY HACKATHON 2024
    ('private-security-hackathon', 'redteam.alpha', 'https://i.pravatar.cc/100?img=77', 1),
    ('private-security-hackathon', 'bluecore', 'https://i.pravatar.cc/100?img=78', 2),
    ('private-security-hackathon', 'cyberfox', 'https://i.pravatar.cc/100?img=79', 3),

    -- ĐƯỜNG ĐUA LẬP TRÌNH 2024-2025 - Vòng Chạy Đà
    ('duong-dua-2025-vong-chay-da', 'thegodbridgexd', 'https://i.pravatar.cc/100?img=18', 1),
    ('duong-dua-2025-vong-chay-da', 'kn75*****@gmail.com', 'https://i.pravatar.cc/100?img=9', 2),
    ('duong-dua-2025-vong-chay-da', 'stephit', 'https://i.pravatar.cc/100?img=21', 3),

    -- CODEWAR MID SCHOOL EDITION - Tuần 4
    ('codewar-week-4', 'binminh01', 'https://i.pravatar.cc/100?img=36', 1),
    ('codewar-week-4', 'tranduytanqnu', 'https://i.pravatar.cc/100?img=39', 2),
    ('codewar-week-4', 'trieuvicoding', 'https://i.pravatar.cc/100?img=5', 3),

    -- CODEWAR MID SCHOOL EDITION - Tuần 3
    ('codewar-week-3', 'tintin.1102', 'https://i.pravatar.cc/100?img=7', 1),
    ('codewar-week-3', 'phanquocbinh', 'https://i.pravatar.cc/100?img=56', 2),
    ('codewar-week-3', 'minhchau1101', 'https://i.pravatar.cc/100?img=60', 3),

    -- SASUKE CODEWAR #67
    ('sasuke-codewar-67', 'qing', 'https://i.pravatar.cc/100?img=50', 1),
    ('sasuke-codewar-67', 'minhtan143', 'https://i.pravatar.cc/100?img=57', 2),
    ('sasuke-codewar-67', 'the_closez1', 'https://i.pravatar.cc/100?img=22', 3),

    -- CODE CHALLENGER JULY 2021
    ('code-challenger-july-2021', 'thanh.truon*****', 'https://i.pravatar.cc/100?img=41', 1),
    ('code-challenger-july-2021', 'hoaian******@gmail.com', 'https://i.pravatar.cc/100?img=64', 2),
    ('code-challenger-july-2021', 'khanhhung1508', 'https://i.pravatar.cc/100?img=68', 3);

INSERT INTO challenge_submission (
    challenge_id,
    submission_id,
    title,
    status,
    score,
    description,
    submitted_at
) VALUES
    (
        'duong-dua-2025-vong-bu-pha',
        'duong-dua-2025-vong-bu-pha-final-ensemble',
        'Final ensemble submission',
        'success',
        '0.91234',
        'Kết quả ensemble từ 3 mô hình đạt điểm cao nhất sau vòng tuning cuối.',
        'Submitted 18 hours ago'
    ),
    (
        'duong-dua-2025-vong-bu-pha',
        'duong-dua-2025-vong-bu-pha-feature-updates',
        'Feature store refresh run',
        'success',
        '0.90512',
        'Cập nhật feature store và tái huấn luyện mô hình LightGBM.',
        'Submitted 1 day ago'
    ),
    (
        'duong-dua-2025-vong-bu-pha',
        'duong-dua-2025-vong-bu-pha-runtime-timeout',
        'Pipeline timed out at validation',
        'error',
        NULL,
        'Quy trình dừng lại ở bước evaluate do giới hạn thời gian 30 phút.',
        'Submitted 2 days ago'
    ),
    (
        'duong-dua-2025-vong-bu-pha',
        'duong-dua-2025-vong-bu-pha-first-baseline',
        'Baseline submission - logistic regression',
        'success',
        '0.87211',
        'Bài nộp baseline dùng logistic regression và chuẩn hóa đặc trưng.',
        'Submitted 4 days ago'
    );

-- Seed example notebooks (detail + metadata)
INSERT INTO challenge_notebook (
  id,
  challenge_id,
  detail,
  input_summary,
  input_files,
  input_datasets,
  input_preview,
  output_data,
  logs_data,
  comments_data
)
VALUES
  (
    'tfdf',
    'lap-trinh-tre-2025-final',
    $${"id":"tfdf","title":"House Prices Prediction using TFDF","author":"Carlos Muñoz","updatedAt":"Cập nhật 2 năm trước","comments":660,"score":"12.8k","medal":"gold","pinned":true,"visibility":"all","avatarUrl":"https://i.pravatar.cc/120?img=15","competition":"House Prices - Advanced Regression Techniques","views":"504,403 lượt xem","votes":"12,856","runtime":"18s","language":"Python","tags":["TensorFlow","Decision Forests","Tabular"],"summary":"Notebook này hướng dẫn bạn xây dựng mô hình Random Forest bằng TensorFlow Decision Forests để dự đoán giá nhà.","sections":[{"id":"import","heading":"Import libraries","type":"code","language":"python","content":"import tensorflow as tf\nimport tensorflow_decision_forests as tfdf\nimport pandas as pd\nimport seaborn as sns\nimport matplotlib.pyplot as plt\n\nprint(\"TensorFlow\", tf.__version__)\nprint(\"TF-DF\", tfdf.__version__)"} ,{"id":"load-data","heading":"Load dataset","type":"code","language":"python","content":"train_path = '../input/house-prices-advanced-regression-techniques/train.csv'\ndata = pd.read_csv(train_path)\nprint(data.shape)\ndata.head(3)"},{"id":"eda","heading":"Quick EDA","type":"markdown","content":"Tạo biểu đồ phân phối SalePrice, kiểm tra missing value và chuẩn hoá dữ liệu trước khi huấn luyện."},{"id":"train","heading":"Train model","type":"code","language":"python","content":"dataset = tfdf.keras.pd_dataframe_to_tf_dataset(\n    data.drop('Id', axis=1),\n    label='SalePrice'\n)\n\nmodel = tfdf.keras.RandomForestModel()\nmodel.fit(dataset)\nmodel.make_inspector().evaluation()"},{"id":"submission","heading":"Create submission","type":"markdown","content":"Sau khi huấn luyện, tạo submission_tfdf.csv bằng cách dự đoán trên tập test và ghi file CSV."}],"collaborators":[{"name":"Gusthema","role":"Owner","avatarUrl":"https://i.pravatar.cc/120?img=27"},{"name":"Kin","role":"Editor","avatarUrl":"https://i.pravatar.cc/120?img=45"}]}$$,
    $${"dataset":"House Prices - Advanced Regression Techniques","totalSize":"957.39 kB"}$$,
    $${[{"name":"data_description.txt","size":"13.37 kB","type":"text","isActive":true},{"name":"sample_submission.csv","size":"1.31 kB","type":"csv"},{"name":"test.csv","size":"270.56 kB","type":"csv"},{"name":"train.csv","size":"671.15 kB","type":"csv"}]}$$,
    $${[{"name":"train.csv","description":"Training data · 1,460 rows · 81 columns (Id + SalePrice + features)","size":"671.15 kB"},{"name":"test.csv","description":"Test data · 1,458 rows · 80 feature columns (no SalePrice)","size":"270.56 kB"},{"name":"sample_submission.csv","description":"Submission template with example predictions","size":"1.31 kB"}]}$$,
    $$'MSSubClass: Identifies the type of dwelling involved in the sale.\n\n20  1-STORY 1946 & NEWER ALL STYLES\n30  1-STORY 1945 & OLDER\n40  1-STORY W/FINISHED ATTIC ALL AGES\n50  1-1/2 STORY FINISHED ALL AGES\n60  2-STORY 1946 & NEWER\n70  2-STORY 1945 & OLDER\n75  2-1/2 STORY ALL AGES\n80  SPLIT OR MULTI-LEVEL\n85  SPLIT FOYER\n90  DUPLEX - ALL STYLES AND AGES\n120 1-STORY PUD - 1946 & NEWER\n150 1-1/2 STORY PUD - ALL AGES\n160 2-STORY PUD - 1946 & NEWER\n180 PUD - MULTILEVEL - INCL SPLIT LEV/FOYER\n190 2 FAMILY CONVERSION - ALL STYLES AND AGES\n\nMSZoning: Identifies the general zoning classification of the sale.'$$,
    $${"description":"Outputs generated after training TensorFlow Decision Forests on the house prices dataset.","command":"kaggle kernels output gusthema/house-prices-prediction-using-tfdf -p /path/to/dest","destinationHint":"Thay /path/to/dest bằng thư mục bạn muốn lưu file trên máy.","lastUpdated":"Xuất lần cuối: 2 năm trước","totalSize":"42.17 kB","files":[{"name":"submission_tfdf.csv","size":"34.28 kB","type":"csv","description":"File dự đoán SalePrice đã chuẩn hoá để nộp lên leaderboard.","updatedAt":"Cập nhật cùng lần chạy notebook gần nhất."},{"name":"feature_importance.png","size":"7.89 kB","type":"png","description":"Biểu đồ tầm quan trọng của đặc trưng được vẽ từ inspector.","updatedAt":"Cập nhật cùng lần chạy notebook gần nhất."}]}$$,
    $${"status":"success","statusMessage":"Notebook completed and exported submission_tfdf.csv","runtime":"00:01:24","accelerator":"CPU (2 cores)","environment":{"name":"Kaggle Python 3.7 · TPU disabled","linkLabel":"Môi trường notebook","linkUrl":"https://www.kaggle.com/code/gusthema/house-prices-prediction-using-tfdf/settings"},"outputSize":"42.17 kB","downloadUrl":"https://www.kaggle.com/code/gusthema/house-prices-prediction-using-tfdf/log","entries":[{"time":"0.0s","step":1,"message":"[KaggleKernel] Starting execution in public mode…"},{"time":"2.4s","step":2,"message":"Installing tensorflow-decision-forests==1.8.1"},{"time":"19.8s","step":3,"message":"Importing libraries and loading dataset (1,460 rows, 81 columns)"},{"time":"48.2s","step":4,"message":"Training RandomForestModel with 300 trees…"},{"time":"71.5s","step":5,"message":"Out-of-bag evaluation: RMSE 0.123, R² 0.91"},{"time":"83.9s","step":6,"message":"Writing submission_tfdf.csv and feature_importance.png to /kaggle/working"}]}$$,
    $${"total":4,"appreciationTotal":2,"comments":[{"id":"mustafa-emre-gok","author":{"name":"Mustafa Emre Gök","avatarUrl":"https://i.pravatar.cc/120?img=48"},"postedAgo":"Đăng 4 tháng trước","version":"Version 2 of 2","content":"Notebook rất hữu ích, rõ ràng từng bước. Cảm ơn tác giả!","likes":5,"reactions":[{"type":"heart","count":1},{"type":"celebrate","count":1}],"replies":[{"id":"gusthema","author":{"name":"Gusthema","avatarUrl":"https://i.pravatar.cc/120?img=27"},"postedAgo":"Đăng 3 tháng trước","version":"Version 2 of 2","content":"Cảm ơn bạn đã ghé xem và phản hồi!","likes":2}]},{"id":"tamanna-fardusy","author":{"name":"Tamanna Fardusy","avatarUrl":"https://i.pravatar.cc/120?img=25"},"postedAgo":"Đăng 2 năm trước","version":"Version 2 of 2","content":"Đúng thứ mình cần để nhập môn Decision Forests.","likes":6,"reactions":[{"type":"heart","count":3}]}]}$$
  ),
  (
    'torch',
    'lap-trinh-tre-2025-final',
    $${"id":"torch","title":"House price prediction - PyTorch và TensorFlow","author":"Jenny Kim","updatedAt":"Cập nhật 1 ngày trước","comments":0,"score":"3.4k","visibility":["all","shared"],"avatarUrl":"https://i.pravatar.cc/120?img=24","competition":"House Prices - Advanced Regression Techniques","views":"25,301 lượt xem","votes":"3,412","runtime":"32s","language":"Python","tags":["PyTorch","TensorFlow","Ensemble"],"summary":"So sánh hai pipeline PyTorch và TensorFlow với cùng preprocessing để đánh giá hiệu quả.","sections":[{"id":"overview","heading":"Overview","type":"markdown","content":"Thiết lập hai pipeline độc lập, sau đó ensemble kết quả dự đoán."},{"id":"imports","heading":"Imports","type":"code","language":"python","content":"import torch\nfrom torch import nn\nimport tensorflow as tf\nimport pandas as pd"},{"id":"training-loop","heading":"Training loops","type":"code","language":"python","content":"# PyTorch training loop (simplified)\nfor epoch in range(25):\n    optimizer.zero_grad()\n    preds = model(batch_x)\n    loss = criterion(preds, batch_y)\n    loss.backward()\n    optimizer.step()"}],"collaborators":[{"name":"Jenny Kim","role":"Owner","avatarUrl":"https://i.pravatar.cc/120?img=24"}]}$$,
    $${"dataset":"House Prices - Advanced Regression Techniques","totalSize":"957.39 kB"}$$,
    $${[{"name":"data_description.txt","size":"13.37 kB","type":"text","isActive":true},{"name":"sample_submission.csv","size":"1.31 kB","type":"csv"},{"name":"test.csv","size":"270.56 kB","type":"csv"},{"name":"train.csv","size":"671.15 kB","type":"csv"}]}$$,
    $${[{"name":"train.csv","description":"Training data · 1,460 rows · 81 columns (Id + SalePrice + features)","size":"671.15 kB"},{"name":"test.csv","description":"Test data · 1,458 rows · 80 feature columns (no SalePrice)","size":"270.56 kB"},{"name":"sample_submission.csv","description":"Submission template with example predictions","size":"1.31 kB"}]}$$,
    $$'MSZoning: Identifies the general zoning classification of the sale.\n\nRL  Residential Low Density\nRM  Residential Medium Density\nC (all)  Commercial\nFV  Floating Village Residential\nRH  Residential High Density'$$,
    $${"description":"Hai file submission được ensemble từ mô hình PyTorch và TensorFlow.","command":"kaggle kernels output jenny-kim/house-price-prediction-dual-pipeline -p /tmp/output","destinationHint":"Sử dụng đường dẫn thư mục rỗng trước khi tải về để tránh ghi đè.","lastUpdated":"Xuất lần cuối: 4 ngày trước","totalSize":"88.4 kB","files":[{"name":"torch_submission.csv","size":"44.1 kB","type":"csv","description":"Kết quả dự đoán từ mô hình PyTorch Lightning.","updatedAt":"Cập nhật lần build gần nhất."},{"name":"tf_submission.csv","size":"44.3 kB","type":"csv","description":"Kết quả dự đoán từ mô hình TensorFlow.","updatedAt":"Cập nhật lần build gần nhất."}]}$$,
    $${"status":"running","statusMessage":"Queued for execution on GPU - expected start in ~2 minutes","runtime":"—","accelerator":"GPU T4 (requested)","environment":{"name":"Kaggle Python 3.10 · PyTorch / TensorFlow","linkLabel":"Thông tin môi trường","linkUrl":"https://www.kaggle.com/code/jenny-kim/house-price-prediction-dual-pipeline/settings"},"outputSize":"—","entries":[{"time":"0.0s","step":1,"message":"Notebook queued. Waiting for available GPU worker…"}]}$$,
    NULL
  ),
  (
    'vision-baseline',
    'private-ml-sprint',
    $${"id":"vision-baseline","title":"PCB Vision Baseline - YOLOv8","author":"Lan Anh","updatedAt":"Cập nhật 2 ngày trước","comments":8,"score":"2.6k","visibility":["all","yours"],"avatarUrl":"https://i.pravatar.cc/120?img=70","competition":"PRIVATE - AI LAB SPRINT 2025","views":"9,420 lượt xem","votes":"1,204","runtime":"11m 24s","language":"Python","tags":["YOLOv8","Computer Vision","MLOps"],"summary":"Baseline chuẩn hoá pipeline huấn luyện YOLOv8 trên dữ liệu lỗi PCB với augmentations và metrics nội bộ.","sections":[{"id":"setup","heading":"Thiết lập môi trường","type":"code","language":"python","content":"!pip install ultralytics==8.1.0\nimport yaml\nfrom ultralytics import YOLO"},{"id":"train","heading":"Huấn luyện mô hình","type":"code","language":"python","content":"model = YOLO('yolov8m.yaml')\nmodel.train(data='pcb.yaml', epochs=80, imgsz=1024, batch=8, device=0)"},{"id":"export","heading":"Xuất mô hình","type":"markdown","content":"Sau khi đạt mAP 0.956, export sang onnx để phục vụ inference thời gian thực."}],"collaborators":[{"name":"Lan Anh","role":"Owner","avatarUrl":"https://i.pravatar.cc/120?img=70"},{"name":"Huyền Lab","role":"Evaluator","avatarUrl":"https://i.pravatar.cc/120?img=72"}]}$$,
    $${"dataset":"PCB Defect Detection Dataset","totalSize":"45.8 GB"}$$,
    $${[{"name":"pcb_train_manifest.json","size":"1.2 MB","type":"text","isActive":true},{"name":"pcb_annotations.csv","size":"4.3 MB","type":"csv"},{"name":"class_mapping.csv","size":"6 KB","type":"csv"}]}$$,
    $${[{"name":"train-tiles.zip","description":"Ảnh train đã lát gạch 1024x1024 kèm label defect/no-defect.","size":"36.5 GB"},{"name":"val-tiles.zip","description":"Ảnh validation cân bằng từng lớp lỗi.","size":"7.1 GB"}]}$$,
    $$'DefectClass,Description\nscratch,Tách lớp bề mặt\nmissing_component,Thiếu linh kiện\nmisalignment,Lệch chân hàn'$$,
    $${"description":"Model checkpoint và báo cáo metrics cho sprint vòng 2.","command":"aws s3 cp s3://ai-lab-private/ml-sprint-2025/outputs/vision-baseline ./outputs --recursive","destinationHint":"Yêu cầu quyền IAM ai-lab để tải về.","lastUpdated":"Xuất lần cuối: 1 ngày trước","totalSize":"212 MB","files":[{"name":"yolov8m-pcb.pt","size":"209 MB","type":"zip","description":"Checkpoint cuối cùng với mAP 0.956.","updatedAt":"12 giờ trước"},{"name":"metrics.json","size":"36 KB","type":"txt","description":"Chi tiết precision/recall theo lớp.","updatedAt":"12 giờ trước"}]}$$,
    $${"status":"success","statusMessage":"Training finished - best mAP 0.956","runtime":"01:11:35","accelerator":"NVIDIA A100","environment":{"name":"Internal Kubeflow · PyTorch 2.2","linkLabel":"Xem job","linkUrl":"https://kubeflow.ai-lab/jobs/vision-baseline"},"outputSize":"1.2 GB","downloadUrl":null,"entries":[{"time":"00:05","step":1,"message":"Mounting S3 dataset shards…"},{"time":"07:42","step":58,"message":"Epoch 10/80: mAP 0.912 (best so far)"},{"time":"61:27","step":456,"message":"Exporting best weights to /mnt/output"}]}$$,
    $${"total":3,"appreciationTotal":1,"comments":[{"id":"huyennn.lab","author":{"name":"Huyền Lab","avatarUrl":"https://i.pravatar.cc/120?img=72"},"postedAgo":"Đăng 20 giờ trước","version":"v4","content":"Baseline ngon, suggest thử batch size 16 xem tốc độ inference cải thiện không.","likes":2}]}$$
  ),
  (
    'deployment-playbook',
    'private-ml-sprint',
    $${"id":"deployment-playbook","title":"Deployment Playbook - Jetson Inference","author":"Ngọc Lê","updatedAt":"Cập nhật 10 giờ trước","comments":3,"score":"940","visibility":["all","shared"],"avatarUrl":"https://i.pravatar.cc/120?img=74","competition":"PRIVATE - AI LAB SPRINT 2025","views":"4,102 lượt xem","votes":"612","runtime":"6m 40s","language":"Python","tags":["Deployment","MLOps","Jetson"],"summary":"Playbook triển khai mô hình nhận diện lỗi lên NVIDIA Jetson với TensorRT và giám sát Prometheus.","sections":[{"id":"convert","heading":"Chuyển đổi TensorRT","type":"code","language":"python","content":"import tensorrt as trt\nimport onnx\n\nonnx_path = 'runs/detect/train/weights/best.onnx'\nengine_path = 'runs/engine/best.plan'"},{"id":"docker","heading":"Dockerfile sản xuất","type":"markdown","content":"Dockerfile sử dụng L4T-base, cài TensorRT runtime và stream inference qua gRPC."},{"id":"monitor","heading":"Giám sát","type":"markdown","content":"Prometheus exporter theo dõi FPS, latency, GPU utilisation và gửi cảnh báo Slack."}],"collaborators":[{"name":"Ngọc Lê","role":"Owner","avatarUrl":"https://i.pravatar.cc/120?img=74"},{"name":"AI Ops Team","role":"Reviewer"}]}$$,
    $${"dataset":"PCB Vision Deployment Artifacts","totalSize":"3.6 GB"}$$,
    $${[{"name":"docker/Dockerfile","size":"4.1 KB","type":"text","isActive":true},{"name":"monitoring/prometheus.yaml","size":"2.5 KB","type":"text"}]}$$,
    $${[{"name":"onnx-runtime-bundle.tar.gz","description":"Bundle TensorRT + runtime libs cho Jetson Xavier NX.","size":"3.6 GB"}]}$$,
    $$'FROM nvcr.io/nvidia/l4t-base:r35.3.1\nRUN apt-get update && apt-get install -y python3-pip\nCOPY . /app'$$,
    NULL,
    NULL,
    $${"total":2,"appreciationTotal":0,"comments":[{"id":"ai-ops-team","author":{"name":"AI Ops Team"},"postedAgo":"Đăng 5 giờ trước","version":"v2","content":"Đã sync vào runbook, cần bổ sung phần auto-scaling metrics.","likes":1}]}$$
  );

COMMIT;
