# Module Analyze Chatbot

Chatbot phân tích dữ liệu thông minh - cho phép người dùng hỏi đáp bằng ngôn ngữ tự nhiên để phân tích dataset.

---

## Tổng quan

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           ANALYZE CHATBOT MODULE                            │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│   User Upload CSV ──► GCS ──► DuckDB ──► Session Ready                     │
│                                                                             │
│   User Question ──► Intent Classifier ──► Router ──► Response              │
│                           │                                                 │
│                           ├── query ──────► NL2SQL ──► DuckDB ──► Chart    │
│                           ├── strategic ──► Reasoning ──► Insights         │
│                           ├── metadata ───► LLM ──► Dataset Info           │
│                           ├── help ───────► LLM ──► Suggestions            │
│                           └── greeting ───► LLM ──► Friendly Response      │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Luồng hoạt động chính

### 1. Upload Dataset & Tạo Session

```
┌──────────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐
│  User    │────►│   API    │────►│   GCS    │────►│  DuckDB  │
│  Upload  │     │  Server  │     │ Storage  │     │  Engine  │
└──────────┘     └──────────┘     └──────────┘     └──────────┘
     │                                                   │
     │                                                   ▼
     │                                          ┌──────────────┐
     │                                          │ Compute Stats│
     │                                          │ - Columns    │
     │                                          │ - Data Types │
     │                                          │ - Null %     │
     │                                          │ - Unique     │
     │                                          └──────────────┘
     │                                                   │
     ▼                                                   ▼
┌──────────────────────────────────────────────────────────────┐
│                    SESSION READY                              │
│  - DuckDB table: session_{timestamp}                         │
│  - Column metadata saved to PostgreSQL                       │
│  - User can start chatting                                   │
└──────────────────────────────────────────────────────────────┘
```

**Chi tiết:**
1. User upload file CSV/Excel
2. File được lưu lên Google Cloud Storage (GCS)
3. Server download file về temp folder
4. DuckDB đọc file bằng `read_csv_auto()` → tạo table
5. Compute statistics cho từng column (null%, unique, min/max...)
6. Lưu metadata vào PostgreSQL
7. Session status = "ready"

---

### 2. Xử lý câu hỏi (Chat Flow)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         CHAT MESSAGE FLOW                                   │
└─────────────────────────────────────────────────────────────────────────────┘

User: "Tổng doanh thu theo tháng là bao nhiêu?"
                    │
                    ▼
        ┌───────────────────────┐
        │  Intent Classifier    │  ◄── Embedding-based (fast, free)
        │  (embedding + cosine) │
        └───────────────────────┘
                    │
                    ▼
            ┌───────────────┐
            │ intent: query │
            │ confidence: 0.85
            └───────────────┘
                    │
                    ▼
        ┌───────────────────────┐
        │      NL2SQL           │  ◄── LLM (Groq/Llama)
        │  Natural Language     │
        │     to SQL            │
        └───────────────────────┘
                    │
                    ▼
        ┌───────────────────────────────────────────┐
        │ SELECT strftime('%Y-%m', order_date) as   │
        │   month, SUM(revenue) as total            │
        │ FROM session_123456                       │
        │ GROUP BY month ORDER BY month             │
        └───────────────────────────────────────────┘
                    │
                    ▼
        ┌───────────────────────┐
        │   DuckDB Execute      │
        └───────────────────────┘
                    │
                    ▼
        ┌───────────────────────┐
        │  Chart Recommendation │  ◄── AI recommend chart type
        │  - Line chart         │
        │  - xAxis: month       │
        │  - yAxis: total       │
        └───────────────────────┘
                    │
                    ▼
        ┌───────────────────────────────────────────┐
        │              RESPONSE                     │
        │  - Answer text                            │
        │  - Data table                             │
        │  - Chart (line/bar/pie)                   │
        │  - SQL query                              │
        │  - Execution time                         │
        └───────────────────────────────────────────┘
```

---

### 3. Intent Classification

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                      INTENT TYPES                                           │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─────────────┐                                                            │
│  │   query     │ ──► NL2SQL ──► DuckDB ──► Chart                            │
│  │             │     "Tổng doanh thu", "Top 10", "Theo tháng"               │
│  └─────────────┘                                                            │
│                                                                             │
│  ┌─────────────┐                                                            │
│  │  strategic  │ ──► Decompose ──► Multi-query ──► Reasoning ──► Insights   │
│  │             │     "Tại sao giảm?", "Làm sao tăng?", "Đề xuất"            │
│  └─────────────┘                                                            │
│                                                                             │
│  ┌─────────────┐                                                            │
│  │  metadata   │ ──► LLM + Context ──► Dataset Info                         │
│  │             │     "Dataset có gì?", "Giải thích cột X"                   │
│  └─────────────┘                                                            │
│                                                                             │
│  ┌─────────────┐                                                            │
│  │    help     │ ──► LLM + Context ──► Suggestions                          │
│  │             │     "Tôi có thể hỏi gì?", "Hướng dẫn"                      │
│  └─────────────┘                                                            │
│                                                                             │
│  ┌─────────────┐                                                            │
│  │  greeting   │ ──► LLM ──► Friendly Response                              │
│  │             │     "Xin chào", "Hello"                                    │
│  └─────────────┘                                                            │
│                                                                             │
│  ┌─────────────┐                                                            │
│  │  off_topic  │ ──► LLM ──► Polite Decline                                 │
│  │             │     "Thời tiết?", "Kể chuyện"                              │
│  └─────────────┘                                                            │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

**Cách hoạt động:**
1. Load intent samples từ `intent-samples.json`
2. Pre-compute embeddings cho tất cả samples (dùng `all-MiniLM-L6-v2`)
3. Khi user hỏi → embed câu hỏi → cosine similarity với centroids
4. Chọn intent có score cao nhất
5. Boost score cho strategic nếu detect keywords (tại sao, làm sao, đề xuất...)

---

### 4. Strategic Reasoning (Câu hỏi chiến lược)

```
User: "Tại sao doanh thu tháng này giảm?"
                    │
                    ▼
        ┌───────────────────────┐
        │   Decompose Question  │
        │   into sub-queries    │
        └───────────────────────┘
                    │
                    ▼
    ┌───────────────────────────────────────────┐
    │  Sub-queries:                             │
    │  1. Doanh thu tháng này vs tháng trước    │
    │  2. Doanh thu theo danh mục               │
    │  3. Doanh thu theo vùng                   │
    │  4. Top sản phẩm giảm mạnh nhất           │
    └───────────────────────────────────────────┘
                    │
                    ▼
        ┌───────────────────────┐
        │  Execute all queries  │
        │  (parallel)           │
        └───────────────────────┘
                    │
                    ▼
        ┌───────────────────────┐
        │   LLM Reasoning       │
        │   Analyze results     │
        │   Generate insights   │
        └───────────────────────┘
                    │
                    ▼
    ┌───────────────────────────────────────────┐
    │  Response:                                │
    │  - Key findings                           │
    │  - Root cause analysis                    │
    │  - Recommendations                        │
    │  - Multiple charts                        │
    │  - Confidence score                       │
    └───────────────────────────────────────────┘
```

---

### 5. Chart Recommendation

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                      CHART TYPE SELECTION                                   │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  Data Pattern              →    Chart Type                                 │
│  ─────────────────────────────────────────────                             │
│  Time series (date + num)  →    Line Chart                                 │
│  Categorical + numeric     →    Bar Chart                                  │
│  Proportions (< 7 items)   →    Pie/Donut Chart                           │
│  Many rows, many columns   →    Table                                      │
│  Single value              →    No chart (just number)                     │
│  Comparison                →    Grouped Bar Chart                          │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

### 6. Tạo báo cáo (Report Generation)

```
┌──────────┐     ┌──────────────┐     ┌──────────────┐     ┌──────────┐
│  User    │────►│   Analyze    │────►│   Generate   │────►│  Report  │
│  Request │     │   Dataset    │     │   Content    │     │   PDF    │
└──────────┘     └──────────────┘     └──────────────┘     └──────────┘
                        │                     │
                        ▼                     ▼
                 ┌─────────────┐      ┌─────────────┐
                 │ Auto queries│      │ AI Generate │
                 │ - Overview  │      │ - Summary   │
                 │ - Top N     │      │ - Insights  │
                 │ - Trends    │      │ - Recommend │
                 │ - Breakdown │      │ - Charts    │
                 └─────────────┘      └─────────────┘
```

---

## Cấu trúc thư mục

```
src/module/analyzeChatbot/
├── ai/                              # AI Services
│   ├── embedding-intent-classifier.service.ts  # Intent classification
│   ├── conversational-response.service.ts      # LLM responses
│   ├── nl2sql.service.ts                       # Natural Language to SQL
│   ├── strategic-reasoning.service.ts          # Strategic analysis
│   ├── chart-recommendation.service.ts         # Chart type selection
│   ├── report-ai.service.ts                    # Report generation AI
│   └── intent-samples.json                     # Training samples
│
├── database/                        # Database Layer
│   ├── duckdb-executor.ts          # DuckDB query execution
│   └── duckdb-shared.ts            # Shared DuckDB instance
│
├── services/                        # Business Logic
│   ├── analysis-session.service.ts # Session management
│   ├── chatbot-analysis.service.ts # Main chat handler
│   ├── report-generator.service.ts # Report generation
│   └── insight-generator.service.ts# Insight generation
│
├── cleaning/                        # Data Cleaning
│   └── data-cleaner.ts             # Clean null, duplicates, etc.
│
├── controllers/                     # API Controllers
│   └── analysis.controller.ts
│
├── routes/                          # API Routes
│   └── analysis.route.ts
│
└── interfaces/                      # TypeScript Interfaces
    └── analysis.interface.ts
```

---

## Tech Stack

| Component | Technology |
|-----------|------------|
| Database (Analytics) | DuckDB (in-process OLAP) |
| Database (Metadata) | PostgreSQL |
| File Storage | Google Cloud Storage |
| LLM | Groq (Llama 3.1/3.3) |
| Embeddings | Xenova/transformers (all-MiniLM-L6-v2) |
| Backend | Node.js + TypeScript + Express |

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/analysis/sessions` | Tạo session mới |
| GET | `/analysis/sessions/:id` | Lấy thông tin session |
| POST | `/analysis/sessions/:id/chat` | Gửi message |
| GET | `/analysis/sessions/:id/history` | Lấy chat history |
| POST | `/analysis/sessions/:id/report` | Tạo báo cáo |
| DELETE | `/analysis/sessions/:id` | Xóa session |

---

## Environment Variables

```env
# DuckDB
DUCKDB_PATH=./data/analysis.duckdb

# Groq LLM
GROQ_API_KEY=your_groq_api_key

# Google Cloud Storage
GCS_BUCKET_NAME=your_bucket
GCS_PROJECT_ID=your_project
```
