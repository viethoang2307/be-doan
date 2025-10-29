\c appdb;

BEGIN;

-- Clean up existing objects when re-running the script locally
DROP TABLE IF EXISTS challenge_submission CASCADE;
DROP TABLE IF EXISTS challenge_discussion_topic CASCADE;
DROP TABLE IF EXISTS challenge_rules CASCADE;
DROP TABLE IF EXISTS challenge_model CASCADE;
DROP TABLE IF EXISTS challenge_data CASCADE;
DROP TABLE IF EXISTS challenge_overview CASCADE;
DROP TABLE IF EXISTS challenge_leaderboard CASCADE;
DROP TABLE IF EXISTS challenge_code CASCADE;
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
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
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
    score TEXT,
    entries INTEGER NOT NULL DEFAULT 0 CHECK (entries >= 0),
    rank SMALLINT NOT NULL CHECK (rank > 0),
    last_submission TEXT,
    joined TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE challenge_rules (
    challenge_id VARCHAR(120) PRIMARY KEY REFERENCES challenge(id) ON DELETE CASCADE,
    description TEXT,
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
    awards JSONB NOT NULL DEFAULT '[]'::jsonb,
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

-- Helpful indexes
CREATE INDEX idx_challenge_status ON challenge (status);
CREATE INDEX idx_challenge_end_date ON challenge (end_date);
CREATE INDEX idx_challenge_is_featured ON challenge (is_featured) WHERE is_featured = TRUE;
CREATE UNIQUE INDEX idx_challenge_leaderboard_rank ON challenge_leaderboard (challenge_id, rank);
CREATE INDEX idx_challenge_overview_challenge ON challenge_overview (challenge_id);
CREATE INDEX idx_challenge_data_challenge ON challenge_data (challenge_id);
CREATE INDEX idx_challenge_model_challenge ON challenge_model (challenge_id);
CREATE INDEX idx_challenge_submission_challenge ON challenge_submission (challenge_id);
CREATE UNIQUE INDEX idx_challenge_submission_submission_id ON challenge_submission (submission_id);
CREATE INDEX idx_challenge_rules_challenge ON challenge_rules (challenge_id);
CREATE INDEX idx_challenge_discussion_challenge ON challenge_discussion_topic (challenge_id);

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


CREATE TRIGGER update_challenge_model_updated_at
    BEFORE UPDATE ON challenge_model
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
  "tagline": "Chinh phá»¥c phÃ²ng thÃ­ nghiá»m dá»¯ liá»u thá»±c chiáº¿n",
  "summary": "Chuá»i thá»­ thÃ¡ch gá»m nhiá»u phÃ²ng giÃºp báº¡n tÄng tá»c ká»¹ nÄng lÃ m sáº¡ch dá»¯ liá»u, xÃ¢y dá»±ng mÃ´ hÃ¬nh vÃ  tá»i Æ°u hÃ³a giáº£i phÃ¡p.",
  "overviewParagraphs": [
    "CÃ¡c phÃ²ng ÄÆ°á»£c thiáº¿t káº¿ mÃ´ phá»ng tÃ¬nh huá»ng dá»¯ liá»u tá»« doanh nghiá»p Äáº¿n sáº£n pháº©m AI.",
    "Há» thá»ng cháº¥m Äiá»m tá»± Äá»ng pháº£n há»i tá»©c thá»i giÃºp Äá»i thi Äiá»u chá»nh chiáº¿n lÆ°á»£c."
  ],
  "descriptionParagraphs": [
    "PhÃ²ng 1 â Data Cleaning: LÃ m sáº¡ch vÃ  tÃ¡i cáº¥u trÃºc táº­p dá»¯ liá»u orders_dirty.csv.",
    "PhÃ²ng 2 â KPI Analytics: TÃ­nh toÃ¡n chá» sá» kinh doanh chuáº©n xÃ¡c vÃ  trá»±c quan.",
    "PhÃ²ng 3 â Visualization Lab: XÃ¢y dá»±ng biá»u Äá» tÆ°Æ¡ng tÃ¡c thá» hiá»n insight quan trá»ng.",
    "PhÃ²ng 4 â Machine Learning: Huáº¥n luyá»n mÃ´ hÃ¬nh dá»± ÄoÃ¡n Äáº¡t ngÆ°á»¡ng tá»i thiá»u há» thá»ng quy Äá»nh.",
    "PhÃ²ng 5 â Optimization: Tá»i Æ°u truy váº¥n dá»¯ liá»u lá»n vá»i yÃªu cáº§u hiá»u nÄng nghiÃªm ngáº·t."
  ],
  "evaluationCriteria": [
    {
      "title": "Há» thá»ng cháº¥m Äa phÃ²ng",
      "weight": "Clean 30% Â· KPI 20% Â· Viz 10% Â· ML 30% Â· Big Data 10%",
      "description": "Äiá»m ÄÆ°á»£c tÃ­nh theo tá»«ng phÃ²ng, yÃªu cáº§u vÆ°á»£t ngÆ°á»¡ng tá»i thiá»u Äá» má» khÃ³a thá»­ thÃ¡ch tiáº¿p theo."
    },
    {
      "title": "ÄÃ¡nh giÃ¡ cá»ng Äá»ng & host",
      "description": "Ban tá» chá»©c kiá»m tra manuscript, notebook vÃ  bÃ¡o cÃ¡o báº£o Äáº£m tÃ­nh minh báº¡ch."
    }
  ],
  "timeline": [
    {
      "title": "Khá»i Äá»ng & ÄÄng kÃ½",
      "date": "2024-01-15",
      "status": "completed",
      "description": "CÃ´ng bá» Äá» bÃ i, má» ÄÄng kÃ½ vÃ  chia sáº» tÃ i liá»u khá»i Äá»ng."
    },
    {
      "title": "Giai Äoáº¡n tÄng tá»c",
      "date": "2024-05-10",
      "status": "active",
      "description": "CÃ¡c Äá»i hoÃ n thiá»n pipeline vÃ  gá»­i báº£n ná»p thá»­ nghiá»m."
    },
    {
      "title": "Chung káº¿t & trao giáº£i",
      "date": "2024-07-26",
      "status": "upcoming",
      "description": "KhÃ³a há» thá»ng ná»p bÃ i, tháº©m Äá»nh káº¿t quáº£ vÃ  cÃ´ng bá» báº£ng xáº¿p háº¡ng cuá»i."
    }
  ],
  "codeRequirements": [
    "Notebook pháº£i tÃ¡i hiá»n ÄÆ°á»£c toÃ n bá» pipeline thÆ°á»ng trá»±c.",
    "Táº¥t cáº£ tham sá» quan trá»ng cáº§n giáº£i thÃ­ch rÃµ rÃ ng trong bÃ¡o cÃ¡o ná»p.",
    "Káº¿t quáº£ cuá»i cÃ¹ng pháº£i cÃ³ hÆ°á»ng dáº«n nhÃ¢n báº£n trong README."
  ],
  "awards": [
    {
      "title": "Giáº£i nháº¥t",
      "prize": "120.000.000â«",
      "description": "Trao cho Äá»i Äáº¡t tá»ng Äiá»m cao nháº¥t vÃ  bÃ¡o cÃ¡o Äáº§y Äá»§."
    },
    {
      "title": "Giáº£i nhÃ¬",
      "prize": "80.000.000â«",
      "description": "DÃ nh cho Äá»i cÃ³ giáº£i phÃ¡p á»n Äá»nh vÃ  thá»i gian xá»­ lÃ½ tá»i Æ°u."
    },
    {
      "title": "Giáº£i Äá» xuáº¥t sÃ¡ng táº¡o",
      "prize": "30.000.000â«",
      "description": "Vinh danh Äá»i cÃ³ Ã½ tÆ°á»ng Äá»c ÄÃ¡o, Äá»t phÃ¡."
    }
  ],
  "metrics": [
    { "label": "Äá»i tham gia", "value": "1.200+", "helper": "Sá» Äá»i ÄÄng kÃ½ há»£p lá»" },
    { "label": "BÃ i ná»p", "value": "9.500", "helper": "ÄÆ°á»£c cháº¥m bá»i host" },
    { "label": "Thá»i gian trung bÃ¬nh", "value": "02g 15p", "helper": "Pipeline Äáº§y Äá»§" }
  ],
  "verification": {
    "required": true,
    "message": "Báº¡n cáº§n hoÃ n táº¥t xÃ¡c minh danh tÃ­nh Äá» xem dá»¯ liá»u háº¡n cháº¿ vÃ  ná»p bÃ i.",
    "cta": "Báº¯t Äáº§u xÃ¡c minh"
  },
  "host": "PhÃ²ng ThÃ­ Nghiá»m Dá»¯ Liá»u",
  "prizePool": "300.000.000â«",
  "startDate": "2024-01-15",
  "closeDate": "2024-07-26",
  "mergerDate": "2024-07-25"
}$$::jsonb AS overview_content,
        $${
  "datasetDescription": "Bá» dá»¯ liá»u bao gá»m táº­p train/test, mÃ´ táº£ trÆ°á»ng vÃ  submission máº«u giÃºp báº¡n khá»i Äá»ng nhanh.",
  "datasetFiles": [
    { "name": "train.csv", "description": "Táº­p huáº¥n luyá»n gá»m cÃ¡c Äáº·c trÆ°ng vÃ  giÃ¡ trá» má»¥c tiÃªu." },
    { "name": "test.csv", "description": "Táº­p kiá»m tra dÃ nh cho bÆ°á»c dá»± ÄoÃ¡n cuá»i cÃ¹ng." },
    { "name": "data_description.txt", "description": "Giáº£i thÃ­ch chi tiáº¿t tá»«ng trÆ°á»ng dá»¯ liá»u." },
    { "name": "sample_submission.csv", "description": "VÃ­ dá»¥ Äá»nh dáº¡ng file ná»p bÃ i." }
  ],
  "dataFields": [
    { "name": "SalePrice", "description": "GiÃ¡ bÃ¡n cá»§a báº¥t Äá»ng sáº£n (biáº¿n má»¥c tiÃªu)." },
    { "name": "MSZoning", "description": "PhÃ¢n loáº¡i khu vá»±c quy hoáº¡ch." },
    { "name": "LotArea", "description": "Diá»n tÃ­ch lÃ´ Äáº¥t (feet vuÃ´ng)." },
    { "name": "Neighborhood", "description": "PhÃ¢n khu Äá»a lÃ½ trong thÃ nh phá»." },
    { "name": "OverallQual", "description": "Cháº¥t lÆ°á»£ng hoÃ n thiá»n tá»ng thá»." }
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
    "description": "Báº¡n cáº§n Äá»ng Ã½ vá»i Äiá»u khoáº£n cá»§a cuá»c thi Äá» xem toÃ n bá» dá»¯ liá»u vÃ  ná»p bÃ i.",
    "buttonLabel": "Join the competition"
  },
  "actions": {
    "joinLabel": "Join the competition",
    "downloadAllLabel": "Download All"
  }
}$$::jsonb AS data_resources,
        $${
  "summary": "Äáº£m báº£o má»i Äá»i chÆ¡i tuÃ¢n thá»§ Äiá»u lá» Äá» giá»¯ sÃ¢n chÆ¡i cÃ´ng báº±ng vÃ  minh báº¡ch.",
  "reportNotice": {
    "title": "Report vi pháº¡m",
    "description": "Náº¿u phÃ¡t hiá»n hÃ nh vi báº¥t thÆ°á»ng, hÃ£y bÃ¡o cÃ¡o ngay Äá» ban tá» chá»©c xá»­ lÃ½ ká»p thá»i.",
    "actionLabel": "Gá»­i bÃ¡o cÃ¡o"
  },
  "participationRules": [
    "Má»i Äá»i tá»i Äa 3 thÃ nh viÃªn, pháº£i ÄÄng kÃ½ vÃ  xÃ¡c minh danh tÃ­nh trÆ°á»c háº¡n chÃ³t.",
    "Má»i ngÃ y ÄÆ°á»£c ná»p tá»i Äa 5 láº§n, há» thá»ng ghi nháº­n Äiá»m cao nháº¥t.",
    "KhÃ´ng chia sáº» dá»¯ liá»u test hoáº·c sá»­ dá»¥ng dá»¯ liá»u vi pháº¡m báº£n quyá»n.",
    "Notebook Äoáº¡t giáº£i pháº£i cÃ´ng khai trong vÃ²ng 48 giá» sau cÃ´ng bá» káº¿t quáº£."
  ],
  "ethics": [
    "TÃ´n trá»ng quyá»n sá» há»¯u trÃ­ tuá» vÃ  trÃ­ch dáº«n nguá»n rÃµ rÃ ng.",
    "KhÃ´ng táº¥n cÃ´ng há» thá»ng hoáº·c can thiá»p báº£ng xáº¿p háº¡ng.",
    "Ban tá» chá»©c cÃ³ quyá»n yÃªu cáº§u tÃ¡i hiá»n káº¿t quáº£ báº¥t cá»© lÃºc nÃ o.",
    "Vi pháº¡m sáº½ bá» há»§y káº¿t quáº£ vÃ  cáº¥m tham gia cÃ¡c mÃ¹a tiáº¿p theo."
  ],
  "commitments": [
    { "title": "Cam káº¿t cá»§a Äá»i thi", "description": "Tham gia Äá»ng nghÄ©a vá»i viá»c báº¡n Äá»ng Ã½ tuÃ¢n thá»§ má»i Äiá»u lá» cá»§a host." },
    { "title": "TÃ´n trá»ng quyáº¿t Äá»nh host", "description": "Má»i tranh cháº¥p Äá»u dá»±a trÃªn luáº­t thi ÄÃ£ cÃ´ng bá»." }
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
        ('lap-trinh-tre-2025-final', 'Láº­p TrÃ¬nh Tráº»', 'CÃ¡c thÃ­ sinh sáº½ hoÃ n thÃ nh cÃ¡c bÃ i táº­p do ban tá» chá»©c ÄÆ°a ra, rÃ¨n luyá»n tÆ° duy sÃ¡ng táº¡o vÃ  ká»¹ nÄng láº­p trÃ¬nh.', 'PhÃ²ng ThÃ­ Nghiá»m Dá»¯ Liá»u', 'VÃ²ng 3 - Chung káº¿t - Khá»i THCS', 'https://images.unsplash.com/photo-1545239351-1141bd82e8a6?auto=format&fit=crop&w=1600&q=80', 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=96&q=80', ARRAY['C++', 'Python', 'Java'], 342, DATE '2025-06-01', DATE '2025-07-26', 'ended', TRUE),
        ('duong-dua-2025-vong-bu-pha', 'ÄÆ¯á»NG ÄUA Láº¬P TRÃNH 2024-2025 - VÃ²ng Bá»©t PhÃ¡', 'CÃ¡c thÃ­ sinh sáº½ hoÃ n thÃ nh cÃ¡c bÃ i táº­p mÃ  ban tá» chá»©c ÄÆ°a ra, tá»« ÄÃ³ rÃ¨n luyá»n tÆ° duy sÃ¡ng táº¡o vÃ  ká»¹ nÄng láº­p trÃ¬nh.', 'PhÃ²ng ThÃ­ Nghiá»m Dá»¯ Liá»u', 'VÃ²ng 2 - Bá»©t phÃ¡', 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1523475472560-d2df97ec485c?auto=format&fit=crop&w=96&q=80', ARRAY['C++', 'Python', 'Java'], 342, DATE '2025-02-01', DATE '2025-04-13', 'ended', FALSE),
        ('private-ml-sprint', 'PRIVATE - AI LAB SPRINT 2025', 'Cuá»c thi ná»i bá» nháº±m ÄÃ¡nh giÃ¡ ká»¹ nÄng xÃ¢y dá»±ng mÃ´ hÃ¬nh AI cá»§a nhÃ³m nghiÃªn cá»©u, gá»m ba vÃ²ng thi trong hai tuáº§n.', 'AI Lab', 'Sprint mÃ¹a xuÃ¢n 2025', 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1581091870622-3401b4f9c71b?auto=format&fit=crop&w=96&q=80', ARRAY['Private', 'Machine Learning', 'Vision'], 24, DATE '2025-04-20', DATE '2025-05-18', 'ongoing', FALSE),
        ('private-security-hackathon', 'PRIVATE - SECURITY HACKATHON 2024', 'Hackathon ná»i bá» vá» báº£o máº­t há» thá»ng, táº­p trung vÃ o phÃ¢n tÃ­ch lá» há»ng vÃ  thá»±c hÃ nh vÃ¡ lá»i trong thá»i gian thá»±c.', 'Security Guild', 'Hackathon quÃ½ 4', 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=96&q=80', ARRAY['Private', 'Security', 'DevSecOps'], 48, DATE '2024-11-01', DATE '2024-12-12', 'upcoming', FALSE),
        ('duong-dua-2025-vong-chay-da', 'ÄÆ¯á»NG ÄUA Láº¬P TRÃNH 2024-2025 - VÃ²ng Cháº¡y ÄÃ ', 'CÃ¡c thÃ­ sinh sáº½ hoÃ n thÃ nh cÃ¡c bÃ i táº­p mÃ  ban tá» chá»©c ÄÆ°a ra, tá»« ÄÃ³ rÃ¨n luyá»n tÆ° duy sÃ¡ng táº¡o vÃ  ká»¹ nÄng láº­p trÃ¬nh.', 'PhÃ²ng ThÃ­ Nghiá»m Dá»¯ Liá»u', 'VÃ²ng 1 - Khá»i Äá»ng', 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1516116216624-53e697fedbea?auto=format&fit=crop&w=96&q=80', ARRAY['Python', 'Java', 'C++'], 1170, DATE '2024-11-01', DATE '2025-02-23', 'ended', FALSE),
        ('codewar-week-4', 'CODEWAR MID SCHOOL EDITION - Tuáº§n 4', 'Báº£ng Äáº¥u tuáº§n #4 CODEWAR - Cuá»c thi láº­p trÃ¬nh dÃ nh cho há»c sinh THCS.', 'PhÃ²ng ThÃ­ Nghiá»m Dá»¯ Liá»u', 'Tuáº§n 4', 'https://images.unsplash.com/photo-1587620931276-d97f4253cdee?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=96&q=80', ARRAY['Python', 'Algorithm', 'Game'], 222, DATE '2024-03-10', DATE '2024-04-14', 'ended', FALSE),
        ('codewar-week-3', 'CODEWAR MID SCHOOL EDITION - Tuáº§n 3', 'Báº£ng Äáº¥u tuáº§n #3 CODEWAR - Cuá»c thi láº­p trÃ¬nh dÃ nh cho há»c sinh THCS.', 'PhÃ²ng ThÃ­ Nghiá»m Dá»¯ Liá»u', 'Tuáº§n 3', 'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1545239351-1141bd82e8a6?auto=format&fit=crop&w=96&q=80', ARRAY['Python', 'JavaScript', 'AI'], 219, DATE '2024-02-15', DATE '2024-04-07', 'ended', FALSE),
        ('sasuke-codewar-67', 'SASUKE CODEWAR #67', 'Cuá»c thi láº­p trÃ¬nh hÃ ng tuáº§n dÃ nh cho ngÆ°á»i yÃªu thÃ­ch láº­p trÃ¬nh táº¡i PhÃ²ng ThÃ­ Nghiá»m Dá»¯ Liá»u.', 'PhÃ²ng ThÃ­ Nghiá»m Dá»¯ Liá»u', 'Tuáº§n 67', 'https://images.unsplash.com/photo-1517430816045-df4b7de11d1d?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1534308143481-c55f00be8bd7?auto=format&fit=crop&w=96&q=80', ARRAY['Sasuke', 'Java', 'Python'], 132, DATE '2021-09-20', DATE '2021-10-25', 'ended', FALSE),
        ('code-challenger-july-2021', 'CODE CHALLENGER JULY 2021', 'Cuá»c thi láº­p trÃ¬nh dÃ nh cho ngÆ°á»i yÃªu thÃ­ch láº­p trÃ¬nh táº¡i PhÃ²ng ThÃ­ Nghiá»m Dá»¯ Liá»u.', 'PhÃ²ng ThÃ­ Nghiá»m Dá»¯ Liá»u', 'ThÃ¡ng 7/2021', 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=96&q=80', ARRAY['Challenger', 'Code', 'C#', 'C++', 'Java', 'Python'], 856, DATE '2021-07-01', DATE '2021-07-30', 'ended', FALSE)
) AS v(id, name, description, organizer, phase, banner_image, logo, tags, participants_count, start_date, end_date, status, is_featured)
CROSS JOIN config;

INSERT INTO challenge_overview (
    challenge_id,
    tagline,
    summary,
    overview_paragraphs,
    description_paragraphs,
    evaluation_criteria,
    awards,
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
    overview_content->'awards',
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
    awards = EXCLUDED.awards,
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
    description
)
SELECT
    id,
    NULLIF(
      CONCAT(
        COALESCE('<p>' || rules_content->>'summary' || '</p>', ''),
        CASE
          WHEN jsonb_array_length(COALESCE(rules_content->'participationRules', '[]'::jsonb)) > 0 THEN
            '<h3>Quy định tham gia</h3><ul>' ||
            COALESCE(
              (
                SELECT string_agg('<li>' || value || '</li>', '')
                FROM jsonb_array_elements_text(COALESCE(rules_content->'participationRules', '[]'::jsonb)) AS pr(value)
              ),
              ''
            ) ||
            '</ul>'
          ELSE ''
        END,
        CASE
          WHEN jsonb_array_length(COALESCE(rules_content->'ethics', '[]'::jsonb)) > 0 THEN
            '<h3>Đạo đức & ứng xử</h3><ul>' ||
            COALESCE(
              (
                SELECT string_agg('<li>' || value || '</li>', '')
                FROM jsonb_array_elements_text(COALESCE(rules_content->'ethics', '[]'::jsonb)) AS et(value)
              ),
              ''
            ) ||
            '</ul>'
          ELSE ''
        END,
        CASE
          WHEN jsonb_array_length(COALESCE(rules_content->'commitments', '[]'::jsonb)) > 0 THEN
            '<h3>Cam kết</h3><ul>' ||
            COALESCE(
              (
                SELECT string_agg(
                  '<li><strong>' || COALESCE(item->>'title', '') || '</strong><br />' ||
                  COALESCE(item->>'description', '') || '</li>',
                  ''
                )
                FROM jsonb_array_elements(COALESCE(rules_content->'commitments', '[]'::jsonb)) AS ct(item)
              ),
              ''
            ) ||
            '</ul>'
          ELSE ''
        END,
        CASE
          WHEN jsonb_typeof(rules_content->'reportNotice') = 'object' THEN
            '<h3>Báo cáo vi phạm</h3><p>' ||
            COALESCE((rules_content->'reportNotice')->>'description', '') ||
            CASE
              WHEN (rules_content->'reportNotice')->>'contactEmail' IS NOT NULL THEN
                ' Liên hệ: <a href="mailto:' || (rules_content->'reportNotice')->>'contactEmail' || '">' ||
                (rules_content->'reportNotice')->>'contactEmail' || '</a>.'
              ELSE ''
            END ||
            '</p>'
          ELSE ''
        END
      ),
      ''
    )
FROM challenge
WHERE rules_content IS NOT NULL
ON CONFLICT (challenge_id) DO UPDATE SET
    description = EXCLUDED.description,
    updated_at = CURRENT_TIMESTAMP;

UPDATE challenge_rules
SET
    compliance = $${
      "checks": [
        {
          "title": "XÃ¡c minh danh tÃ­nh",
          "description": "Má»i thÃ nh viÃªn cáº§n hoÃ n táº¥t xÃ¡c minh tÃ i khoáº£n ná»i bá» trÆ°á»c khi truy cáº­p dá»¯ liá»u private.",
          "responsible": "Ban Äiá»u phá»i sprint"
        },
        {
          "title": "Kiá»m tra notebook",
          "description": "Notebook lá»t top 10 sáº½ ÄÆ°á»£c review reproducibility bá»i AI Ops trong vÃ²ng 24 giá».",
          "responsible": "AI Ops Team"
        },
        {
          "title": "Kiá»m soÃ¡t dá»¯ liá»u",
          "description": "Log truy cáº­p S3 vÃ  Kubeflow ÄÆ°á»£c giÃ¡m sÃ¡t Äá» phÃ¡t hiá»n hÃ nh vi táº£i xuá»ng báº¥t thÆ°á»ng.",
          "responsible": "Security Guild"
        }
      ],
      "penalties": [
        {
          "level": "Cáº£nh cÃ¡o",
          "description": "Vi pháº¡m nháº¹ sáº½ bá» trá»« 10% tá»ng Äiá»m vÃ  pháº£i cÃ´ng khai kháº¯c phá»¥c.",
          "appliesTo": "Thiáº¿u tÃ i liá»u tÃ¡i hiá»n, mÃ´ táº£ káº¿t quáº£ khÃ´ng chÃ­nh xÃ¡c"
        },
        {
          "level": "Loáº¡i khá»i sprint",
          "description": "Chia sáº» dá»¯ liá»u private hoáº·c táº¥n cÃ´ng há» thá»ng sáº½ bá» loáº¡i ngay láº­p tá»©c.",
          "appliesTo": "RÃ² rá» dá»¯ liá»u, phÃ¡ hoáº¡i cÆ¡ sá» háº¡ táº§ng cháº¥m Äiá»m"
        }
      ],
      "escalation": {
        "contact": "compliance@ai-lab.vn",
        "sla": "Pháº£n há»i trong vÃ²ng 8 giá» lÃ m viá»c"
      }
    }$$::jsonb,
    faq = $${[
      {
        "question": "CÃ³ thá» sá»­ dá»¥ng mÃ´ hÃ¬nh pre-trained ná»i bá» khÃ´ng?",
        "answer": "ÄÆ°á»£c phÃ©p náº¿u mÃ´ hÃ¬nh náº±m trong danh sÃ¡ch ÄÆ°á»£c host phÃª duyá»t vÃ  ghi rÃµ nguá»n trong notebook."
      },
      {
        "question": "Khi nÃ o báº£ng xáº¿p háº¡ng bá» khÃ³a?",
        "answer": "Báº£ng xáº¿p háº¡ng public khÃ³a vÃ o 23:59 ngÃ y 25/05, sau ÄÃ³ chá» nháº­n submission final."
      },
      {
        "question": "Äá»i thi cÃ³ thá» xin thÃªm quota GPU?",
        "answer": "Gá»­i yÃªu cáº§u qua kÃªnh #ml-sprint-helpdesk trÃªn Slack, AI Ops sáº½ pháº£n há»i trong 4 giá»."
      }
    ]}$$::jsonb,
    resources = $${[
      {
        "label": "Quy Äá»nh báº£o máº­t ná»i bá»",
        "href": "https://internal.ai-lab.vn/policies/security"
      },
      {
        "label": "Biá»u máº«u bÃ¡o cÃ¡o sá»± cá»",
        "href": "https://forms.gle/report-ml-sprint"
      },
      {
        "label": "Checklist submission cuá»i",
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
    'KhÃ¡m phÃ¡ notebook ná»i báº­t cá»§a cá»ng Äá»ng cho thá»­ thÃ¡ch nÃ y, sao chÃ©p Äá» chá»nh sá»­a vÃ  theo dÃµi cÃ¡c bÃ i báº¡n ÄÃ£ lÆ°u.'::text,
    '[{"value":"all","label":"All"},{"value":"yours","label":"Your Work"},{"value":"shared","label":"Shared With You"},{"value":"bookmarks","label":"Bookmarks"}]'::jsonb,
    '[{"type":"copy_edit","label":"Copy and edit in notebooks"},{"type":"download","label":"Download"},{"type":"add_collection","label":"Add to collection"},{"type":"bookmark","label":"Bookmark"}]'::jsonb,
    '{"newNotebook":"+ New Notebook","filters":"Filters"}'::jsonb,
    'Notebook actions',
    'Choose what you want to do vá»i notebook nÃ y.',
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
    'KhÃ¡m phÃ¡ vÃ  tÃ¡i sá»­ dá»¥ng cÃ¡c mÃ´ hÃ¬nh tá»t nháº¥t cho thá»­ thÃ¡ch {challengeName}.'::text,
    'Search models',
    '{"create":"+ Create Model","filters":"Filters"}'::jsonb,
    '[{"value":"all","label":"All"},{"value":"yours","label":"Your Work"},{"value":"shared","label":"Shared With You"}]'::jsonb,
    '[{"type":"new_model","label":"New notebook"},{"type":"download","label":"Download"}]'::jsonb,
    'Model actions',
    'Thao tÃ¡c vá»i {modelName}.',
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
    description = 'ThÆ° viá»n mÃ´ hÃ¬nh ná»i bá» ÄÃ£ kiá»m thá»­ cho sprint {challengeName}.',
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
          {"label":"Thanks","count":5,"emoji":"ð"},
          {"label":"Party","count":8,"emoji":"ð"},
          {"label":"Cheer","count":6,"emoji":"ð"}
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
          {"label":"Useful","count":12,"emoji":"ð¡"},
          {"label":"Thanks","count":3,"emoji":"ð"}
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
          {"label":"Helpful","count":4,"emoji":"ð¤"}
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
          {"label":"Thanks","count":2,"emoji":"ð"}
        ]}$$::jsonb,
        '[]'::jsonb
    ),
    (
        'ml-sprint-intro-thread',
        'private-ml-sprint',
        'Sprint kickoff: share your first impressions and blockers',
        $${"name":"Trang Bui","avatarUrl":"https://i.pravatar.cc/120?img=31","roleBadge":"Host"}$$::jsonb,
        'Pinned 3d ago â¢ Last reply by Vision Squad',
        9,
        21,
        TRUE,
        'Posted 3 days ago',
        $${[
          {"type":"paragraph","content":"ChÃ o cáº£ Äá»i! ÄÃ¢y lÃ  luá»ng tháº£o luáº­n Äá» má»i ngÆ°á»i cáº­p nháº­t tiáº¿n Äá», cÃ¡c khÃ³ khÄn gáº·p pháº£i vÃ  Äá» xuáº¥t há» trá»£."},
          {"type":"heading","content":"Checklist gá»£i Ã½"},
          {"type":"paragraph","content":"1. ÄÃ£ truy cáº­p ÄÆ°á»£c dataset ná»i bá» chÆ°a?\n2. Pipeline hiá»n táº¡i Äang dá»«ng á» bÆ°á»c nÃ o?\n3. Cáº§n mentor há» trá»£ vá» compute hay modeling?"}
        ]}$$::jsonb,
        $${[
          {"label":"Support","count":6,"emoji":"ð¤"},
          {"label":"Coffee","count":3,"emoji":"â"}
        ]}$$::jsonb,
        $${[
          {
            "id":"vision-squad",
            "author":{"name":"Vision Squad","avatarUrl":"https://i.pravatar.cc/120?img=88","roleBadge":"Team"},
            "postedAgo":"ÄÄng 8 giá» trÆ°á»c",
            "content":"Pipeline detection ÄÃ£ cháº¡y á»n, nhÆ°ng GPU queue hÆ¡i cháº­m. CÃ³ thá» tÄng thÃªm 2 node khÃ´ng?",
            "likes":4,
            "replies":[
              {
                "id":"ops-lead",
                "author":{"name":"Huu An","avatarUrl":"https://i.pravatar.cc/120?img=45","roleBadge":"Ops Lead"},
                "postedAgo":"ÄÄng 4 giá» trÆ°á»c",
                "content":"ÄÃ£ scale lÃªn thÃªm 1 node, vui lÃ²ng thá»­ láº¡i chiá»u nay nhÃ©!",
                "likes":3
              }
            ]
          },
          {
            "id":"data-guild",
            "author":{"name":"Data Guild","avatarUrl":"https://i.pravatar.cc/120?img=92"},
            "postedAgo":"ÄÄng 1 ngÃ y trÆ°á»c",
            "content":"Chia sáº» bá» feature store chuáº©n hÃ³a cho cáº£ Äá»i táº¡i s3://ai-lab-private/ml-sprint-2025/features.",
            "likes":5
          }
        ]}$$::jsonb
    ),
    (
        'ensemble-vs-single',
        'private-ml-sprint',
        'Báº¡n Äang dÃ¹ng ensemble hay single model cho vÃ²ng submission cuá»i?',
        $${"name":"Khoa Tran","avatarUrl":"https://i.pravatar.cc/120?img=29"}$$::jsonb,
        'Posted 12h ago',
        3,
        7,
        FALSE,
        'Posted 12 hours ago',
        $${[
          {"type":"paragraph","content":"Team mÃ¬nh cÃ¢n nháº¯c giá»¯a viá»c Äáº©y má»t mÃ´ hÃ¬nh TabNet tá»i Æ°u hay thá»­ stacking vá»i gradient boosting. Má»i ngÆ°á»i Äang theo chiáº¿n lÆ°á»£c nÃ o?"}
        ]}$$::jsonb,
        $${[
          {"label":"Ensemble FTW","count":2,"emoji":"ð§ "}
        ]}$$::jsonb,
        $${[
          {
            "id":"lan-anh",
            "author":{"name":"Lan Anh","avatarUrl":"https://i.pravatar.cc/120?img=70","roleBadge":"Host"},
            "postedAgo":"ÄÄng 2 giá» trÆ°á»c",
            "content":"Ensemble váº«n cho Äiá»m cao hÆ¡n ~0.004. Tuy nhiÃªn nhá» kiá»m tra thá»i gian inference trÆ°á»c khi ná»p nhÃ©!",
            "likes":3
          },
          {
            "id":"minh-ng",
            "author":{"name":"Minh Ng","avatarUrl":"https://i.pravatar.cc/120?img=18"},
            "postedAgo":"ÄÄng 1 giá» trÆ°á»c",
            "content":"Single model + feature store á»n Äá»nh Äá» trÃ¡nh rá»§i ro, tá»¥i mÃ¬nh sáº½ merge káº¿t quáº£ náº¿u cÃ²n thá»i gian.",
            "likes":2
          }
        ]}$$::jsonb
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
INSERT INTO challenge_leaderboard (challenge_id, display_name, avatar_url, score, entries, rank, last_submission, joined)
VALUES
    -- LAP TRINH TRE 2025 - CHUNG KET
    ('lap-trinh-tre-2025-final', 'leolee', 'https://i.pravatar.cc/100?img=32', NULL, 0, 1, NULL, NULL),
    ('lap-trinh-tre-2025-final', 'happyland', 'https://i.pravatar.cc/100?img=12', NULL, 0, 2, NULL, NULL),
    ('lap-trinh-tre-2025-final', 'binminh01', 'https://i.pravatar.cc/100?img=45', NULL, 0, 3, NULL, NULL),

    -- DUONG DUA LAP TRINH 2024-2025 - VONG BUT PHA
    ('duong-dua-2025-vong-bu-pha', 'leolee', 'https://i.pravatar.cc/100?img=14', NULL, 0, 1, NULL, NULL),
    ('duong-dua-2025-vong-bu-pha', 'happyland', 'https://i.pravatar.cc/100?img=27', NULL, 0, 2, NULL, NULL),
    ('duong-dua-2025-vong-bu-pha', 'binminh01', 'https://i.pravatar.cc/100?img=43', NULL, 0, 3, NULL, NULL),

    -- PRIVATE - AI LAB SPRINT 2025
    ('private-ml-sprint', 'Lanh Anh', 'https://i.pravatar.cc/100?img=70', '0.00044', 18, 1, 'Cap nhat cuoi: 2 gio truoc', 'Tham gia: 2023-05-12'),
    ('private-ml-sprint', 'Huyen Lab', 'https://i.pravatar.cc/100?img=72', '0.00046', 16, 2, 'Cap nhat cuoi: 5 gio truoc', 'Tham gia: 2023-11-02'),
    ('private-ml-sprint', 'Ngoc Le', 'https://i.pravatar.cc/100?img=74', '0.00048', 14, 3, 'Cap nhat cuoi: 1 ngay truoc', 'Tham gia: 2024-01-20'),

    -- PRIVATE - SECURITY HACKATHON 2024
    ('private-security-hackathon', 'redteam.alpha', 'https://i.pravatar.cc/100?img=77', NULL, 0, 1, NULL, NULL),
    ('private-security-hackathon', 'bluecore', 'https://i.pravatar.cc/100?img=78', NULL, 0, 2, NULL, NULL),
    ('private-security-hackathon', 'cyberfox', 'https://i.pravatar.cc/100?img=79', NULL, 0, 3, NULL, NULL),

    -- DUONG DUA LAP TRINH 2024-2025 - VONG CHAY DA
    ('duong-dua-2025-vong-chay-da', 'thegodbridgexd', 'https://i.pravatar.cc/100?img=18', NULL, 0, 1, NULL, NULL),
    ('duong-dua-2025-vong-chay-da', 'kn75*****@gmail.com', 'https://i.pravatar.cc/100?img=9', NULL, 0, 2, NULL, NULL),
    ('duong-dua-2025-vong-chay-da', 'stephit', 'https://i.pravatar.cc/100?img=21', NULL, 0, 3, NULL, NULL),

    -- CODEWAR MID SCHOOL EDITION - TUAN 4
    ('codewar-week-4', 'binminh01', 'https://i.pravatar.cc/100?img=36', NULL, 0, 1, NULL, NULL),
    ('codewar-week-4', 'tranduytanqnu', 'https://i.pravatar.cc/100?img=39', NULL, 0, 2, NULL, NULL),
    ('codewar-week-4', 'trieuvicoding', 'https://i.pravatar.cc/100?img=5', NULL, 0, 3, NULL, NULL),

    -- CODEWAR MID SCHOOL EDITION - TUAN 3
    ('codewar-week-3', 'tintin.1102', 'https://i.pravatar.cc/100?img=7', NULL, 0, 1, NULL, NULL),
    ('codewar-week-3', 'phanquocbinh', 'https://i.pravatar.cc/100?img=56', NULL, 0, 2, NULL, NULL),
    ('codewar-week-3', 'minhchau1101', 'https://i.pravatar.cc/100?img=60', NULL, 0, 3, NULL, NULL),

    -- SASUKE CODEWAR #67
    ('sasuke-codewar-67', 'qing', 'https://i.pravatar.cc/100?img=50', NULL, 0, 1, NULL, NULL),
    ('sasuke-codewar-67', 'minhtan143', 'https://i.pravatar.cc/100?img=57', NULL, 0, 2, NULL, NULL),
    ('sasuke-codewar-67', 'the_closez1', 'https://i.pravatar.cc/100?img=22', NULL, 0, 3, NULL, NULL),

    -- CODE CHALLENGER JULY 2021
    ('code-challenger-july-2021', 'thanh.truon*****', 'https://i.pravatar.cc/100?img=41', NULL, 0, 1, NULL, NULL),
    ('code-challenger-july-2021', 'hoaian******@gmail.com', 'https://i.pravatar.cc/100?img=64', NULL, 0, 2, NULL, NULL),
    ('code-challenger-july-2021', 'khanhhung1508', 'https://i.pravatar.cc/100?img=68', NULL, 0, 3, NULL, NULL);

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
        'Káº¿t quáº£ ensemble tá»« 3 mÃ´ hÃ¬nh Äáº¡t Äiá»m cao nháº¥t sau vÃ²ng tuning cuá»i.',
        'Submitted 18 hours ago'
    ),
    (
        'duong-dua-2025-vong-bu-pha',
        'duong-dua-2025-vong-bu-pha-feature-updates',
        'Feature store refresh run',
        'success',
        '0.90512',
        'Cáº­p nháº­t feature store vÃ  tÃ¡i huáº¥n luyá»n mÃ´ hÃ¬nh LightGBM.',
        'Submitted 1 day ago'
    ),
    (
        'duong-dua-2025-vong-bu-pha',
        'duong-dua-2025-vong-bu-pha-runtime-timeout',
        'Pipeline timed out at validation',
        'error',
        NULL,
        'Quy trÃ¬nh dá»«ng láº¡i á» bÆ°á»c evaluate do giá»i háº¡n thá»i gian 30 phÃºt.',
        'Submitted 2 days ago'
    ),
    (
        'duong-dua-2025-vong-bu-pha',
        'duong-dua-2025-vong-bu-pha-first-baseline',
        'Baseline submission - logistic regression',
        'success',
        '0.87211',
        'BÃ i ná»p baseline dÃ¹ng logistic regression vÃ  chuáº©n hÃ³a Äáº·c trÆ°ng.',
        'Submitted 4 days ago'
    );

-- Seed example notebooks (detail + metadata) - REMOVED
/* Removed notebook INSERT statements
  (
    'tfdf',
    'lap-trinh-tre-2025-final',
    $${"id":"tfdf","title":"House Prices Prediction using TFDF","author":"Carlos MuÃ±oz","updatedAt":"Cáº­p nháº­t 2 nÄm trÆ°á»c","comments":660,"score":"12.8k","medal":"gold","pinned":true,"visibility":"all","avatarUrl":"https://i.pravatar.cc/120?img=15","competition":"House Prices - Advanced Regression Techniques","views":"504,403 lÆ°á»£t xem","votes":"12,856","runtime":"18s","language":"Python","tags":["TensorFlow","Decision Forests","Tabular"],"summary":"Notebook nÃ y hÆ°á»ng dáº«n báº¡n xÃ¢y dá»±ng mÃ´ hÃ¬nh Random Forest báº±ng TensorFlow Decision Forests Äá» dá»± ÄoÃ¡n giÃ¡ nhÃ .","sections":[{"id":"import","heading":"Import libraries","type":"code","language":"python","content":"import tensorflow as tf\nimport tensorflow_decision_forests as tfdf\nimport pandas as pd\nimport seaborn as sns\nimport matplotlib.pyplot as plt\n\nprint(\"TensorFlow\", tf.__version__)\nprint(\"TF-DF\", tfdf.__version__)"} ,{"id":"load-data","heading":"Load dataset","type":"code","language":"python","content":"train_path = '../input/house-prices-advanced-regression-techniques/train.csv'\ndata = pd.read_csv(train_path)\nprint(data.shape)\ndata.head(3)"},{"id":"eda","heading":"Quick EDA","type":"markdown","content":"Táº¡o biá»u Äá» phÃ¢n phá»i SalePrice, kiá»m tra missing value vÃ  chuáº©n hoÃ¡ dá»¯ liá»u trÆ°á»c khi huáº¥n luyá»n."},{"id":"train","heading":"Train model","type":"code","language":"python","content":"dataset = tfdf.keras.pd_dataframe_to_tf_dataset(\n    data.drop('Id', axis=1),\n    label='SalePrice'\n)\n\nmodel = tfdf.keras.RandomForestModel()\nmodel.fit(dataset)\nmodel.make_inspector().evaluation()"},{"id":"submission","heading":"Create submission","type":"markdown","content":"Sau khi huáº¥n luyá»n, táº¡o submission_tfdf.csv báº±ng cÃ¡ch dá»± ÄoÃ¡n trÃªn táº­p test vÃ  ghi file CSV."}],"collaborators":[{"name":"Gusthema","role":"Owner","avatarUrl":"https://i.pravatar.cc/120?img=27"},{"name":"Kin","role":"Editor","avatarUrl":"https://i.pravatar.cc/120?img=45"}]}$$,
    $${"dataset":"House Prices - Advanced Regression Techniques","totalSize":"957.39 kB"}$$,
    $${[{"name":"data_description.txt","size":"13.37 kB","type":"text","isActive":true},{"name":"sample_submission.csv","size":"1.31 kB","type":"csv"},{"name":"test.csv","size":"270.56 kB","type":"csv"},{"name":"train.csv","size":"671.15 kB","type":"csv"}]}$$,
    $${[{"name":"train.csv","description":"Training data Â· 1,460 rows Â· 81 columns (Id + SalePrice + features)","size":"671.15 kB"},{"name":"test.csv","description":"Test data Â· 1,458 rows Â· 80 feature columns (no SalePrice)","size":"270.56 kB"},{"name":"sample_submission.csv","description":"Submission template with example predictions","size":"1.31 kB"}]}$$,
    $$'MSSubClass: Identifies the type of dwelling involved in the sale.\n\n20  1-STORY 1946 & NEWER ALL STYLES\n30  1-STORY 1945 & OLDER\n40  1-STORY W/FINISHED ATTIC ALL AGES\n50  1-1/2 STORY FINISHED ALL AGES\n60  2-STORY 1946 & NEWER\n70  2-STORY 1945 & OLDER\n75  2-1/2 STORY ALL AGES\n80  SPLIT OR MULTI-LEVEL\n85  SPLIT FOYER\n90  DUPLEX - ALL STYLES AND AGES\n120 1-STORY PUD - 1946 & NEWER\n150 1-1/2 STORY PUD - ALL AGES\n160 2-STORY PUD - 1946 & NEWER\n180 PUD - MULTILEVEL - INCL SPLIT LEV/FOYER\n190 2 FAMILY CONVERSION - ALL STYLES AND AGES\n\nMSZoning: Identifies the general zoning classification of the sale.'$$,
    $${"description":"Outputs generated after training TensorFlow Decision Forests on the house prices dataset.","command":"kaggle kernels output gusthema/house-prices-prediction-using-tfdf -p /path/to/dest","destinationHint":"Thay /path/to/dest báº±ng thÆ° má»¥c báº¡n muá»n lÆ°u file trÃªn mÃ¡y.","lastUpdated":"Xuáº¥t láº§n cuá»i: 2 nÄm trÆ°á»c","totalSize":"42.17 kB","files":[{"name":"submission_tfdf.csv","size":"34.28 kB","type":"csv","description":"File dá»± ÄoÃ¡n SalePrice ÄÃ£ chuáº©n hoÃ¡ Äá» ná»p lÃªn leaderboard.","updatedAt":"Cáº­p nháº­t cÃ¹ng láº§n cháº¡y notebook gáº§n nháº¥t."},{"name":"feature_importance.png","size":"7.89 kB","type":"png","description":"Biá»u Äá» táº§m quan trá»ng cá»§a Äáº·c trÆ°ng ÄÆ°á»£c váº½ tá»« inspector.","updatedAt":"Cáº­p nháº­t cÃ¹ng láº§n cháº¡y notebook gáº§n nháº¥t."}]}$$,
    $${"status":"success","statusMessage":"Notebook completed and exported submission_tfdf.csv","runtime":"00:01:24","accelerator":"CPU (2 cores)","environment":{"name":"Kaggle Python 3.7 Â· TPU disabled","linkLabel":"MÃ´i trÆ°á»ng notebook","linkUrl":"https://www.kaggle.com/code/gusthema/house-prices-prediction-using-tfdf/settings"},"outputSize":"42.17 kB","downloadUrl":"https://www.kaggle.com/code/gusthema/house-prices-prediction-using-tfdf/log","entries":[{"time":"0.0s","step":1,"message":"[KaggleKernel] Starting execution in public modeâ¦"},{"time":"2.4s","step":2,"message":"Installing tensorflow-decision-forests==1.8.1"},{"time":"19.8s","step":3,"message":"Importing libraries and loading dataset (1,460 rows, 81 columns)"},{"time":"48.2s","step":4,"message":"Training RandomForestModel with 300 treesâ¦"},{"time":"71.5s","step":5,"message":"Out-of-bag evaluation: RMSE 0.123, RÂ² 0.91"},{"time":"83.9s","step":6,"message":"Writing submission_tfdf.csv and feature_importance.png to /kaggle/working"}]}$$,
    $${"total":4,"appreciationTotal":2,"comments":[{"id":"mustafa-emre-gok","author":{"name":"Mustafa Emre GÃ¶k","avatarUrl":"https://i.pravatar.cc/120?img=48"},"postedAgo":"ÄÄng 4 thÃ¡ng trÆ°á»c","version":"Version 2 of 2","content":"Notebook ráº¥t há»¯u Ã­ch, rÃµ rÃ ng tá»«ng bÆ°á»c. Cáº£m Æ¡n tÃ¡c giáº£!","likes":5,"reactions":[{"type":"heart","count":1},{"type":"celebrate","count":1}],"replies":[{"id":"gusthema","author":{"name":"Gusthema","avatarUrl":"https://i.pravatar.cc/120?img=27"},"postedAgo":"ÄÄng 3 thÃ¡ng trÆ°á»c","version":"Version 2 of 2","content":"Cáº£m Æ¡n báº¡n ÄÃ£ ghÃ© xem vÃ  pháº£n há»i!","likes":2}]},{"id":"tamanna-fardusy","author":{"name":"Tamanna Fardusy","avatarUrl":"https://i.pravatar.cc/120?img=25"},"postedAgo":"ÄÄng 2 nÄm trÆ°á»c","version":"Version 2 of 2","content":"ÄÃºng thá»© mÃ¬nh cáº§n Äá» nháº­p mÃ´n Decision Forests.","likes":6,"reactions":[{"type":"heart","count":3}]}]}$$
  ),
  (
    'torch',
    'lap-trinh-tre-2025-final',
    $${"id":"torch","title":"House price prediction - PyTorch vÃ  TensorFlow","author":"Jenny Kim","updatedAt":"Cáº­p nháº­t 1 ngÃ y trÆ°á»c","comments":0,"score":"3.4k","visibility":["all","shared"],"avatarUrl":"https://i.pravatar.cc/120?img=24","competition":"House Prices - Advanced Regression Techniques","views":"25,301 lÆ°á»£t xem","votes":"3,412","runtime":"32s","language":"Python","tags":["PyTorch","TensorFlow","Ensemble"],"summary":"So sÃ¡nh hai pipeline PyTorch vÃ  TensorFlow vá»i cÃ¹ng preprocessing Äá» ÄÃ¡nh giÃ¡ hiá»u quáº£.","sections":[{"id":"overview","heading":"Overview","type":"markdown","content":"Thiáº¿t láº­p hai pipeline Äá»c láº­p, sau ÄÃ³ ensemble káº¿t quáº£ dá»± ÄoÃ¡n."},{"id":"imports","heading":"Imports","type":"code","language":"python","content":"import torch\nfrom torch import nn\nimport tensorflow as tf\nimport pandas as pd"},{"id":"training-loop","heading":"Training loops","type":"code","language":"python","content":"# PyTorch training loop (simplified)\nfor epoch in range(25):\n    optimizer.zero_grad()\n    preds = model(batch_x)\n    loss = criterion(preds, batch_y)\n    loss.backward()\n    optimizer.step()"}],"collaborators":[{"name":"Jenny Kim","role":"Owner","avatarUrl":"https://i.pravatar.cc/120?img=24"}]}$$,
    $${"dataset":"House Prices - Advanced Regression Techniques","totalSize":"957.39 kB"}$$,
    $${[{"name":"data_description.txt","size":"13.37 kB","type":"text","isActive":true},{"name":"sample_submission.csv","size":"1.31 kB","type":"csv"},{"name":"test.csv","size":"270.56 kB","type":"csv"},{"name":"train.csv","size":"671.15 kB","type":"csv"}]}$$,
    $${[{"name":"train.csv","description":"Training data Â· 1,460 rows Â· 81 columns (Id + SalePrice + features)","size":"671.15 kB"},{"name":"test.csv","description":"Test data Â· 1,458 rows Â· 80 feature columns (no SalePrice)","size":"270.56 kB"},{"name":"sample_submission.csv","description":"Submission template with example predictions","size":"1.31 kB"}]}$$,
    $$'MSZoning: Identifies the general zoning classification of the sale.\n\nRL  Residential Low Density\nRM  Residential Medium Density\nC (all)  Commercial\nFV  Floating Village Residential\nRH  Residential High Density'$$,
    $${"description":"Hai file submission ÄÆ°á»£c ensemble tá»« mÃ´ hÃ¬nh PyTorch vÃ  TensorFlow.","command":"kaggle kernels output jenny-kim/house-price-prediction-dual-pipeline -p /tmp/output","destinationHint":"Sá»­ dá»¥ng ÄÆ°á»ng dáº«n thÆ° má»¥c rá»ng trÆ°á»c khi táº£i vá» Äá» trÃ¡nh ghi ÄÃ¨.","lastUpdated":"Xuáº¥t láº§n cuá»i: 4 ngÃ y trÆ°á»c","totalSize":"88.4 kB","files":[{"name":"torch_submission.csv","size":"44.1 kB","type":"csv","description":"Káº¿t quáº£ dá»± ÄoÃ¡n tá»« mÃ´ hÃ¬nh PyTorch Lightning.","updatedAt":"Cáº­p nháº­t láº§n build gáº§n nháº¥t."},{"name":"tf_submission.csv","size":"44.3 kB","type":"csv","description":"Káº¿t quáº£ dá»± ÄoÃ¡n tá»« mÃ´ hÃ¬nh TensorFlow.","updatedAt":"Cáº­p nháº­t láº§n build gáº§n nháº¥t."}]}$$,
    $${"status":"running","statusMessage":"Queued for execution on GPU - expected start in ~2 minutes","runtime":"â","accelerator":"GPU T4 (requested)","environment":{"name":"Kaggle Python 3.10 Â· PyTorch / TensorFlow","linkLabel":"ThÃ´ng tin mÃ´i trÆ°á»ng","linkUrl":"https://www.kaggle.com/code/jenny-kim/house-price-prediction-dual-pipeline/settings"},"outputSize":"â","entries":[{"time":"0.0s","step":1,"message":"Notebook queued. Waiting for available GPU workerâ¦"}]}$$,
    NULL
  ),
  (
    'vision-baseline',
    'private-ml-sprint',
    $${"id":"vision-baseline","title":"PCB Vision Baseline - YOLOv8","author":"Lan Anh","updatedAt":"Cáº­p nháº­t 2 ngÃ y trÆ°á»c","comments":8,"score":"2.6k","visibility":["all","yours"],"avatarUrl":"https://i.pravatar.cc/120?img=70","competition":"PRIVATE - AI LAB SPRINT 2025","views":"9,420 lÆ°á»£t xem","votes":"1,204","runtime":"11m 24s","language":"Python","tags":["YOLOv8","Computer Vision","MLOps"],"summary":"Baseline chuáº©n hoÃ¡ pipeline huáº¥n luyá»n YOLOv8 trÃªn dá»¯ liá»u lá»i PCB vá»i augmentations vÃ  metrics ná»i bá».","sections":[{"id":"setup","heading":"Thiáº¿t láº­p mÃ´i trÆ°á»ng","type":"code","language":"python","content":"!pip install ultralytics==8.1.0\nimport yaml\nfrom ultralytics import YOLO"},{"id":"train","heading":"Huáº¥n luyá»n mÃ´ hÃ¬nh","type":"code","language":"python","content":"model = YOLO('yolov8m.yaml')\nmodel.train(data='pcb.yaml', epochs=80, imgsz=1024, batch=8, device=0)"},{"id":"export","heading":"Xuáº¥t mÃ´ hÃ¬nh","type":"markdown","content":"Sau khi Äáº¡t mAP 0.956, export sang onnx Äá» phá»¥c vá»¥ inference thá»i gian thá»±c."}],"collaborators":[{"name":"Lan Anh","role":"Owner","avatarUrl":"https://i.pravatar.cc/120?img=70"},{"name":"Huyá»n Lab","role":"Evaluator","avatarUrl":"https://i.pravatar.cc/120?img=72"}]}$$,
    $${"dataset":"PCB Defect Detection Dataset","totalSize":"45.8 GB"}$$,
    $${[{"name":"pcb_train_manifest.json","size":"1.2 MB","type":"text","isActive":true},{"name":"pcb_annotations.csv","size":"4.3 MB","type":"csv"},{"name":"class_mapping.csv","size":"6 KB","type":"csv"}]}$$,
    $${[{"name":"train-tiles.zip","description":"áº¢nh train ÄÃ£ lÃ¡t gáº¡ch 1024x1024 kÃ¨m label defect/no-defect.","size":"36.5 GB"},{"name":"val-tiles.zip","description":"áº¢nh validation cÃ¢n báº±ng tá»«ng lá»p lá»i.","size":"7.1 GB"}]}$$,
    $$'DefectClass,Description\nscratch,TÃ¡ch lá»p bá» máº·t\nmissing_component,Thiáº¿u linh kiá»n\nmisalignment,Lá»ch chÃ¢n hÃ n'$$,
    $${"description":"Model checkpoint vÃ  bÃ¡o cÃ¡o metrics cho sprint vÃ²ng 2.","command":"aws s3 cp s3://ai-lab-private/ml-sprint-2025/outputs/vision-baseline ./outputs --recursive","destinationHint":"YÃªu cáº§u quyá»n IAM ai-lab Äá» táº£i vá».","lastUpdated":"Xuáº¥t láº§n cuá»i: 1 ngÃ y trÆ°á»c","totalSize":"212 MB","files":[{"name":"yolov8m-pcb.pt","size":"209 MB","type":"zip","description":"Checkpoint cuá»i cÃ¹ng vá»i mAP 0.956.","updatedAt":"12 giá» trÆ°á»c"},{"name":"metrics.json","size":"36 KB","type":"txt","description":"Chi tiáº¿t precision/recall theo lá»p.","updatedAt":"12 giá» trÆ°á»c"}]}$$,
    $${"status":"success","statusMessage":"Training finished - best mAP 0.956","runtime":"01:11:35","accelerator":"NVIDIA A100","environment":{"name":"Internal Kubeflow Â· PyTorch 2.2","linkLabel":"Xem job","linkUrl":"https://kubeflow.ai-lab/jobs/vision-baseline"},"outputSize":"1.2 GB","downloadUrl":null,"entries":[{"time":"00:05","step":1,"message":"Mounting S3 dataset shardsâ¦"},{"time":"07:42","step":58,"message":"Epoch 10/80: mAP 0.912 (best so far)"},{"time":"61:27","step":456,"message":"Exporting best weights to /mnt/output"}]}$$,
    $${"total":3,"appreciationTotal":1,"comments":[{"id":"huyennn.lab","author":{"name":"Huyá»n Lab","avatarUrl":"https://i.pravatar.cc/120?img=72"},"postedAgo":"ÄÄng 20 giá» trÆ°á»c","version":"v4","content":"Baseline ngon, suggest thá»­ batch size 16 xem tá»c Äá» inference cáº£i thiá»n khÃ´ng.","likes":2}]}$$
  ),
  (
    'deployment-playbook',
    'private-ml-sprint',
    $${"id":"deployment-playbook","title":"Deployment Playbook - Jetson Inference","author":"Ngá»c LÃª","updatedAt":"Cáº­p nháº­t 10 giá» trÆ°á»c","comments":3,"score":"940","visibility":["all","shared"],"avatarUrl":"https://i.pravatar.cc/120?img=74","competition":"PRIVATE - AI LAB SPRINT 2025","views":"4,102 lÆ°á»£t xem","votes":"612","runtime":"6m 40s","language":"Python","tags":["Deployment","MLOps","Jetson"],"summary":"Playbook triá»n khai mÃ´ hÃ¬nh nháº­n diá»n lá»i lÃªn NVIDIA Jetson vá»i TensorRT vÃ  giÃ¡m sÃ¡t Prometheus.","sections":[{"id":"convert","heading":"Chuyá»n Äá»i TensorRT","type":"code","language":"python","content":"import tensorrt as trt\nimport onnx\n\nonnx_path = 'runs/detect/train/weights/best.onnx'\nengine_path = 'runs/engine/best.plan'"},{"id":"docker","heading":"Dockerfile sáº£n xuáº¥t","type":"markdown","content":"Dockerfile sá»­ dá»¥ng L4T-base, cÃ i TensorRT runtime vÃ  stream inference qua gRPC."},{"id":"monitor","heading":"GiÃ¡m sÃ¡t","type":"markdown","content":"Prometheus exporter theo dÃµi FPS, latency, GPU utilisation vÃ  gá»­i cáº£nh bÃ¡o Slack."}],"collaborators":[{"name":"Ngá»c LÃª","role":"Owner","avatarUrl":"https://i.pravatar.cc/120?img=74"},{"name":"AI Ops Team","role":"Reviewer"}]}$$,
    $${"dataset":"PCB Vision Deployment Artifacts","totalSize":"3.6 GB"}$$,
    $${[{"name":"docker/Dockerfile","size":"4.1 KB","type":"text","isActive":true},{"name":"monitoring/prometheus.yaml","size":"2.5 KB","type":"text"}]}$$,
    $${[{"name":"onnx-runtime-bundle.tar.gz","description":"Bundle TensorRT + runtime libs cho Jetson Xavier NX.","size":"3.6 GB"}]}$$,
    $$'FROM nvcr.io/nvidia/l4t-base:r35.3.1\nRUN apt-get update && apt-get install -y python3-pip\nCOPY . /app'$$,
    NULL,
    NULL,
    $${"total":2,"appreciationTotal":0,"comments":[{"id":"ai-ops-team","author":{"name":"AI Ops Team"},"postedAgo":"ÄÄng 5 giá» trÆ°á»c","version":"v2","content":"ÄÃ£ sync vÃ o runbook, cáº§n bá» sung pháº§n auto-scaling metrics.","likes":1}]}$$
  );

COMMIT;

