# 🏗️ Analysis Chatbot Module - Kiến trúc chi tiết

## 📋 Mục lục
1. [Tổng quan](#1-tổng-quan)
2. [Cấu trúc thư mục](#2-cấu-trúc-thư-mục)
3. [Entities (Database Models)](#3-entities)
4. [Interfaces](#4-interfaces)
5. [Services](#5-services)
6. [AI Services](#6-ai-services)
7. [Flow chi tiết](#7-flow-chi-tiết)
8. [API Endpoints](#8-api-endpoints)

---

## 1. Tổng quan

### 1.1 Mục đích
Module cho phép người dùng phân tích dữ liệu bằng ngôn ngữ tự nhiên (Tiếng Việt/English).

### 1.2 Tech Stack
- **DuckDB**: In-memory OLAP database cho query analytics
- **Groq AI (Llama 3.3 70B)**: LLM cho NL2SQL, chart recommendation, report generation
- **TypeORM + PostgreSQL**: Lưu trữ sessions, messages, reports
- **Google Cloud Storage**: Lưu trữ datasets

### 1.3 Architecture Overview
```
┌─────────────┐    ┌──────────────┐    ┌─────────────┐
│  Frontend   │───▶│  Controller  │───▶│  Services   │
└─────────────┘    └──────────────┘    └─────────────┘
                                              │
                   ┌──────────────────────────┼──────────────────────────┐
                   │                          │                          │
                   ▼                          ▼                          ▼
            ┌─────────────┐           ┌─────────────┐           ┌─────────────┐
            │  DuckDB     │           │  Groq AI    │           │ PostgreSQL  │
            │  (Query)    │           │  (LLM)      │           │ (Storage)   │
            └─────────────┘           └─────────────┘           └─────────────┘
```

---

## 2. Cấu trúc thư mục

```
src/module/analyzeChatbot/
├── ai/                              # AI Services (Groq)
│   ├── nl2sql.service.ts            # Natural Language → SQL
│   ├── chart-recommendation.service.ts
│   ├── strategic-reasoning.service.ts
│   ├── query-suggestions.service.ts
│   ├── report-ai.service.ts
│   └── result-explainer.service.ts
│
├── services/                        # Business Logic
│   ├── analysis-session.service.ts  # Session management
│   ├── chatbot-analysis.service.ts  # Chat handling
│   ├── insight-generator.service.ts # Auto insights
│   └── report-generator.service.ts  # Report generation
│
├── database/                        # DuckDB
│   ├── duckdb-executor.ts           # Query executor
│   └── duckdb-shared.ts             # Shared instance
│
├── cleaning/                        # Data Cleaning
│   └── data-cleaner.ts
│
├── controllers/
│   └── analysis.controller.ts
│
├── routes/
│   └── analysis.route.ts
│
├── interfaces/
│   ├── analysis.interface.ts
│   └── chatbot.interface.ts
│
└── schema/
    └── gcs-catalog.ts               # GCS file handling
```


---

## 3. Entities

### 3.1 AnalysisSessionEntity
```typescript
// Bảng: analysis_sessions
// Mục đích: Lưu thông tin phiên phân tích

{
  id: number                    // Primary key
  user: UserEntity              // FK → users
  dataset: DatasetEntity        // FK → datasets
  sessionName: string           // Tên session
  status: 'initializing' | 'ready' | 'analyzing' | 'error' | 'closed'
  
  // DuckDB metadata
  duckdbTableName: string       // Tên bảng trong DuckDB (unique)
  duckdbCleanedTable?: string   // Tên bảng đã clean
  
  // Statistics
  totalRows: number
  totalColumns: number
  fileSizeBytes?: number
  dataLoadedAt?: Date
  
  // Cleaning
  isCleaned: boolean
  cleaningOptions?: object
  cleanedAt?: Date
  lastActivityAt?: Date
  
  // Relations
  columns: SessionColumnEntity[]
  messages: ChatMessageEntity[]
  insights: AnalysisInsightEntity[]
  reports: AnalysisReportEntity[]
}
```

### 3.2 SessionColumnEntity
```typescript
// Bảng: session_columns
// Mục đích: Lưu thống kê từng cột của dataset

{
  id: number
  session: AnalysisSessionEntity  // FK → analysis_sessions
  columnName: string              // Tên cột gốc
  displayName?: string            // Tên hiển thị thân thiện
  columnIndex: number
  dataType: string                // VARCHAR, INTEGER, DOUBLE, DATE...
  
  // Statistics
  nullCount: number
  nullPercentage: number
  uniqueCount: number
  
  // Numeric stats
  minValue?: number
  maxValue?: number
  meanValue?: number
  medianValue?: number
  stdDev?: number
  
  // String stats
  minLength?: number
  maxLength?: number
  avgLength?: number
  
  sampleValues?: any[]
}
```

### 3.3 ChatMessageEntity
```typescript
// Bảng: chat_messages
// Mục đích: Lưu lịch sử chat

{
  id: number
  session: AnalysisSessionEntity
  role: 'user' | 'assistant' | 'system'
  content: string                 // Nội dung message
  
  // Assistant response fields
  answer?: string                 // Text response
  data?: any[]                    // Query results
  sql?: string                    // SQL đã execute
  executionTime?: number          // ms
  chart?: IChartData              // Chart recommendation
  
  // Strategic analysis metadata
  metadata?: {
    isStrategicAnalysis: boolean
    queryCount: number
    confidence: number
    recommendations: string[]
    charts: IChartData[]          // Multiple charts
  }
}
```

### 3.4 AnalysisReportEntity
```typescript
// Bảng: analysis_reports
// Mục đích: Lưu báo cáo đã generate

{
  id: number
  session: AnalysisSessionEntity
  reportType: 'summary' | 'detailed' | 'custom'
  title: string
  sections: ReportSection[]       // JSONB
  format: 'json' | 'pdf' | 'html'
  fileUrl?: string
  generatedAt: Date
}
```


---

## 4. Interfaces

### 4.1 IQueryResult
```typescript
// Kết quả từ DuckDB query
interface IQueryResult {
  columns: string[]        // Tên các cột
  rows: any[]              // Dữ liệu
  rowCount: number         // Số dòng
  executionTimeMs: number  // Thời gian thực thi
}
```

### 4.2 IChartData
```typescript
// Dữ liệu biểu đồ
interface IChartData {
  type: 'bar' | 'line' | 'pie' | 'donut' | 'scatter' | 'area' | 
        'stacked_bar' | 'histogram' | 'heatmap' | 'table'
  title: string
  subtitle?: string
  description: string
  xAxis: string            // Column name (technical)
  yAxis: string
  xAxisLabel?: string      // Human-friendly label
  yAxisLabel?: string
  config?: IChartConfig
  insights?: string[]
  confidence?: number      // 0-1
}
```

### 4.3 IChartConfig
```typescript
interface IChartConfig {
  colors?: string[]
  showLegend?: boolean
  showGrid?: boolean
  showLabels?: boolean
  labelFormat?: string
  valueFormat?: string     // 'number' | 'currency' | 'percent'
  dateFormat?: string
  sortBy?: 'value' | 'label' | 'none'
  sortOrder?: 'asc' | 'desc'
  limit?: number
  stacked?: boolean
}
```

### 4.4 QuerySuggestion
```typescript
// Gợi ý câu hỏi với độ khó
interface QuerySuggestion {
  question: string
  description: string
  difficulty: 'easy' | 'medium' | 'hard' | 'expert'
  category: 'basic' | 'aggregation' | 'comparison' | 'trend' | 'advanced' | 'strategic'
  expectedComplexity: string
}
```

### 4.5 ReportSection
```typescript
interface ReportSection {
  type: 'executive_summary' | 'overview' | 'data_quality' | 
        'columns' | 'insights' | 'recommendations' | 
        'suggested_queries' | 'conclusion'
  title: string
  content?: any
  charts?: any[]
  tables?: any[]
  insights?: any[]
}
```


---

## 5. Services

### 5.1 AnalysisSessionService
**File:** `services/analysis-session.service.ts`
**Mục đích:** Quản lý session phân tích

```typescript
@injectable()
class AnalysisSessionService {
  
  // Tạo session mới
  async createSession(request: ICreateSessionRequest): Promise<AnalysisSessionEntity>
  // 1. Tạo record trong DB
  // 2. Load data từ GCS vào DuckDB
  // 3. Tính statistics cho từng column
  // 4. Generate displayName cho columns
  
  // Lấy danh sách sessions của user
  async getUserSessions(userId: number): Promise<AnalysisSessionEntity[]>
  
  // Lấy chi tiết session
  async getSession(sessionId: number): Promise<AnalysisSessionEntity | null>
  
  // Lấy overview với statistics
  async getSessionOverview(sessionId: number): Promise<ISessionOverview>
  // Returns: { session, columns, overview: { fileSize, completeness, dataQualityScore } }
  
  // Lấy thông tin columns
  async getColumnDetails(sessionId: number, columnName?: string): Promise<SessionColumnEntity[]>
  
  // Apply data cleaning
  async applyDataCleaning(sessionId: number, options: CleaningOptions): Promise<void>
  
  // Đóng session
  async closeSession(sessionId: number): Promise<void>
  
  // Lấy DuckDB executor
  getDuckDBExecutor(): DuckDBExecutor
}
```

### 5.2 ChatbotAnalysisService
**File:** `services/chatbot-analysis.service.ts`
**Mục đích:** Xử lý chat với AI

```typescript
@injectable()
class ChatbotAnalysisService {
  
  // Gửi message và nhận response
  async sendMessage(request: SendMessageRequest): Promise<ChatMessageEntity>
  // Flow:
  // 1. Validate session
  // 2. Save user message
  // 3. Check: isStrategicQuestion() ?
  //    - Yes → handleStrategicQuestion()
  //    - No  → naturalLanguageToSQL() → executeQuery()
  // 4. detectAndFormatChart()
  // 5. generateResponseMessage()
  // 6. Save assistant message
  
  // Execute SQL trực tiếp
  async executeQuery(request: ExecuteQueryRequest): Promise<ChatMessageEntity>
  
  // Lấy lịch sử chat
  async getChatHistory(sessionId: number, limit?: number): Promise<ChatMessageEntity[]>
  
  // Gợi ý câu hỏi với difficulty levels
  async suggestQueries(sessionId: number, difficulty?: string): Promise<SuggestionsOutput>
  
  // === Private methods ===
  
  // Xử lý câu hỏi chiến lược (nhiều sub-queries)
  private async handleStrategicQuestion(...): Promise<ChatMessageEntity>
  
  // Convert NL → SQL
  private async naturalLanguageToSQL(sessionId, question, tableName): Promise<NL2SQLResult>
  
  // Execute query trên DuckDB
  private async executeQueryInternal(sessionId, sql): Promise<IQueryResult>
  
  // Detect và format chart
  private async detectAndFormatChart(result, query, displayNames): Promise<IChartData | null>
  
  // Generate response message
  private generateResponseMessage(result, chart, displayNames): string
  
  // Check câu hỏi không liên quan
  private checkUnrelatedQuestion(question, columnNames): { isUnrelated, message }
}
```

### 5.3 ReportGeneratorService
**File:** `services/report-generator.service.ts`
**Mục đích:** Tạo báo cáo phân tích

```typescript
@injectable()
class ReportGeneratorService {
  
  // Generate report với AI
  async generateReport(sessionId: number, reportType: ReportType): Promise<AnalysisReportEntity>
  // Flow:
  // 1. Gather data: overview, columns, insights, chatHistory
  // 2. Call generateAIReport() → AI content
  // 3. buildSections() based on reportType
  // 4. Save to DB
  
  // Generate custom report
  async generateCustomReport(sessionId, title, sectionTypes): Promise<AnalysisReportEntity>
  
  // Get report by ID
  async getReport(reportId: number): Promise<AnalysisReportEntity | null>
  
  // Get all reports for session
  async getSessionReports(sessionId: number): Promise<AnalysisReportEntity[]>
  
  // Export to JSON
  async exportToJSON(reportId: number): Promise<string>
  
  // Delete report
  async deleteReport(reportId: number): Promise<void>
}
```

### 5.4 InsightGeneratorService
**File:** `services/insight-generator.service.ts`
**Mục đích:** Tự động phát hiện insights từ data

```typescript
@injectable()
class InsightGeneratorService {
  
  // Generate tất cả insights
  async generateAllInsights(sessionId: number): Promise<AnalysisInsightEntity[]>
  
  // Lấy insights với filters
  async getInsights(sessionId: number, filters?: InsightFilters): Promise<AnalysisInsightEntity[]>
}
```


---

## 6. AI Services

### 6.1 NL2SQL Service
**File:** `ai/nl2sql.service.ts`
**Mục đích:** Convert ngôn ngữ tự nhiên → SQL

```typescript
// Initialize (gọi 1 lần khi app start)
async function initializeNL2SQL(): Promise<void>

// Generate SQL với retry
async function generateSQLWithRetry(request: NL2SQLRequest, maxRetries?: number): Promise<NL2SQLResponse>

// Request
interface NL2SQLRequest {
  query: string                    // Câu hỏi của user
  schema: DatabaseSchema           // Schema của bảng
  conversationHistory?: Array<{    // Context hội thoại
    role: 'user' | 'assistant'
    content: string
  }>
}

// Response
interface NL2SQLResponse {
  status: 'success' | 'error' | 'clarification'
  sql?: string                     // SQL query
  explanation?: string             // Giải thích
  error?: string
  clarificationQuestion?: string   // Câu hỏi làm rõ
  confidence?: number              // 0-1
}
```

**Prompt Strategy:**
- System prompt chứa schema, rules, examples
- Yêu cầu trả về JSON với confidence score
- Nếu confidence < 0.7 → yêu cầu clarification
- Support cả Tiếng Việt và English

### 6.2 Chart Recommendation Service
**File:** `ai/chart-recommendation.service.ts`
**Mục đích:** Đề xuất loại biểu đồ phù hợp

```typescript
// Recommend chart type
async function recommendChart(request: RecommendationRequest): Promise<ChartRecommendation>

// Detect column types từ data
function detectColumnTypes(columns: string[], rows: any[]): Record<string, ColumnType>

// Request
interface RecommendationRequest {
  userQuery: string
  columns: string[]
  rows: any[]
  rowCount: number
  columnTypes: Record<string, 'numeric' | 'string' | 'date' | 'boolean'>
}
```

**Chart Selection Rules:**
| Data Pattern | Chart Type |
|--------------|------------|
| Trend theo thời gian | line, area |
| So sánh categories | bar |
| Tỷ lệ phần trăm (< 7 items) | pie, donut |
| Top N ranking | bar (sorted) |
| Phân bố dữ liệu | histogram |
| Correlation | scatter, heatmap |
| Data phức tạp | table |

### 6.3 Strategic Reasoning Service
**File:** `ai/strategic-reasoning.service.ts`
**Mục đích:** Xử lý câu hỏi business phức tạp

```typescript
// Check có phải strategic question không
function isStrategicQuestion(question: string): boolean
// Patterns: "đề xuất", "chiến lược", "phân tích", "tại sao", "insight"...

// Decompose câu hỏi thành sub-queries
async function decomposeQuestion(
  question: string, 
  tableName: string, 
  columns: ColumnInfo[]
): Promise<DecomposedQuery>

// Generate strategic analysis từ kết quả
async function generateStrategicAnalysis(input: ReasoningInput): Promise<ReasoningOutput>

// Format response
function formatStrategicResponse(analysis: ReasoningOutput): string
```

**Pipeline:**
```
User Question (Business-level)
    ↓
[isStrategicQuestion] → Check patterns
    ↓
[decomposeQuestion] → Tách thành 2-5 SQL queries
    ↓
[Execute all queries] → Gather data
    ↓
[generateStrategicAnalysis] → AI reasoning
    ↓
Final Response (summary, insights, strategy, recommendations)
```

### 6.4 Query Suggestions Service
**File:** `ai/query-suggestions.service.ts`
**Mục đích:** Generate gợi ý câu hỏi với difficulty levels

```typescript
async function generateQuerySuggestions(input: SuggestionsInput): Promise<SuggestionsOutput>

// Output
interface SuggestionsOutput {
  suggestions: QuerySuggestion[]
  byDifficulty: {
    easy: QuerySuggestion[]      // SELECT cơ bản, COUNT
    medium: QuerySuggestion[]    // GROUP BY, TOP N
    hard: QuerySuggestion[]      // So sánh, xu hướng
    expert: QuerySuggestion[]    // Strategic analysis
  }
}

// Helper functions
function getDifficultyLabel(difficulty: DifficultyLevel): string
// 'easy' → '🟢 Dễ', 'expert' → '🔴 Chuyên gia'

function getCategoryLabel(category: string): string
// 'aggregation' → 'Tổng hợp', 'strategic' → 'Chiến lược'
```

### 6.5 Report AI Service
**File:** `ai/report-ai.service.ts`
**Mục đích:** Generate nội dung báo cáo bằng AI

```typescript
async function generateAIReport(input: AIReportInput): Promise<AIReportOutput>

// Input
interface AIReportInput {
  sessionName: string
  datasetName: string
  totalRows: number
  totalColumns: number
  completeness: number
  qualityScore: number
  columns: ColumnSummary[]
  insights: InsightSummary[]
  chatHistory?: ChatSummary[]
}

// Output
interface AIReportOutput {
  executiveSummary: string       // Tóm tắt 2-3 câu
  keyFindings: string[]          // 3-5 phát hiện quan trọng
  dataQualityAnalysis: string    // Phân tích chất lượng
  recommendations: AIRecommendation[]  // Đề xuất với priority
  suggestedQueries: string[]     // Câu hỏi gợi ý
  conclusion: string             // Kết luận
}
```


---

## 7. Flow chi tiết

### 7.1 Flow: Tạo Session

```
┌─────────────────────────────────────────────────────────────────────┐
│ POST /api/analysis/sessions                                         │
│ Body: { datasetId: 123, sessionName: "Sales Analysis" }            │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 1. AnalysisController.createSession()                               │
│    - Validate user authentication                                   │
│    - Parse request body                                             │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 2. AnalysisSessionService.createSession()                           │
│    a. Create session record (status = 'initializing')               │
│    b. Generate unique duckdbTableName: "session_{id}_data"          │
│    c. Get dataset info from DatasetEntity                           │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 3. Load data vào DuckDB                                             │
│    a. Download file từ GCS                                          │
│    b. DuckDB: CREATE TABLE session_X_data AS SELECT * FROM 'file'   │
│    c. Count rows, columns                                           │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 4. Calculate column statistics                                      │
│    For each column:                                                 │
│    - dataType (VARCHAR, INTEGER, DOUBLE...)                         │
│    - nullCount, nullPercentage                                      │
│    - uniqueCount                                                    │
│    - min, max, mean, median, stdDev (numeric)                       │
│    - minLength, maxLength, avgLength (string)                       │
│    - sampleValues (5 random values)                                 │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 5. Generate displayName cho columns                                 │
│    "customer_id" → "Mã khách hàng"                                  │
│    "total_revenue" → "Tổng doanh thu"                               │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 6. Update session status = 'ready'                                  │
│    Return session entity                                            │
└─────────────────────────────────────────────────────────────────────┘
```

### 7.2 Flow: Chat với AI (Simple Question)

```
┌─────────────────────────────────────────────────────────────────────┐
│ POST /api/analysis/sessions/66/chat                                 │
│ Body: { message: "Top 10 khách hàng có doanh thu cao nhất" }       │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 1. ChatbotAnalysisService.sendMessage()                             │
│    - Validate session (status = 'ready')                            │
│    - Save user message (role = 'user')                              │
│    - Update session status = 'analyzing'                            │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 2. isStrategicQuestion() → false (simple question)                  │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 3. naturalLanguageToSQL()                                           │
│    a. Get column details + displayNames                             │
│    b. Build schema for NL2SQL                                       │
│    c. Get conversation history (last 10 messages)                   │
│    d. Call generateSQLWithRetry()                                   │
│       → Groq AI generates SQL                                       │
│    e. Check confidence:                                             │
│       - < 0.7 → return clarification message                        │
│       - >= 0.7 → continue                                           │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 4. executeQueryInternal()                                           │
│    - DuckDB.all(sql)                                                │
│    - Measure execution time                                         │
│    - Return { columns, rows, rowCount, executionTimeMs }            │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 5. detectAndFormatChart()                                           │
│    a. detectColumnTypes() → numeric, string, date, boolean          │
│    b. recommendChart() → Groq AI                                    │
│    c. Add xAxisLabel, yAxisLabel from displayNames                  │
│    d. Return IChartData                                             │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 6. generateResponseMessage()                                        │
│    - Format với displayNames                                        │
│    - Add insights (max, min, avg)                                   │
│    - Add chart info                                                 │
│    Example: "Mình tìm thấy **10 kết quả** cho bạn! 📋              │
│              📌 Điểm nổi bật:                                       │
│              • Cao nhất: **ABC** với Doanh thu = **150,000,000**"   │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 7. Save assistant message                                           │
│    { role: 'assistant', answer, data, sql, executionTime, chart }   │
│    Update session status = 'ready'                                  │
└─────────────────────────────────────────────────────────────────────┘
```

### 7.3 Flow: Chat với AI (Strategic Question)

```
┌─────────────────────────────────────────────────────────────────────┐
│ POST /api/analysis/sessions/66/chat                                 │
│ Body: { message: "Phân tích xu hướng và đề xuất chiến lược" }      │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 1. isStrategicQuestion() → true                                     │
│    Matched pattern: "đề xuất", "chiến lược", "phân tích"            │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 2. handleStrategicQuestion()                                        │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 3. decomposeQuestion() → Groq AI                                    │
│    Output: {                                                        │
│      isStrategicQuestion: true,                                     │
│      reasoning: "Cần phân tích nhiều khía cạnh...",                 │
│      subQueries: [                                                  │
│        { id: "q1", purpose: "Xu hướng doanh thu theo tháng",        │
│          sql: "SELECT month, SUM(revenue)..." },                    │
│        { id: "q2", purpose: "Top sản phẩm",                         │
│          sql: "SELECT product, SUM(quantity)..." },                 │
│        { id: "q3", purpose: "Phân bố khách hàng",                   │
│          sql: "SELECT region, COUNT(*)..." }                        │
│      ]                                                              │
│    }                                                                │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 4. Execute all sub-queries                                          │
│    For each subQuery:                                               │
│      - executeQueryInternal(sql)                                    │
│      - Collect { purpose, data, columns }                           │
│      - Continue even if one fails                                   │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 5. generateStrategicAnalysis() → Groq AI                            │
│    Input: originalQuestion + all queryResults                       │
│    Output: {                                                        │
│      summary: "Tóm tắt phân tích...",                               │
│      insights: [                                                    │
│        { title, finding, implication }                              │
│      ],                                                             │
│      strategy: "Chiến lược đề xuất...",                             │
│      recommendations: ["Đề xuất 1", "Đề xuất 2"],                   │
│      confidence: 0.85                                               │
│    }                                                                │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 6. Create multiple charts (max 3)                                   │
│    For each query result with data:                                 │
│      - detectAndFormatChart()                                       │
│      - Add purpose as subtitle                                      │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 7. formatStrategicResponse()                                        │
│    📊 **Tóm tắt phân tích:**                                        │
│    ...                                                              │
│    🔍 **Các phát hiện chính:**                                      │
│    1. Title: Finding + Implication                                  │
│    🎯 **Chiến lược đề xuất:**                                       │
│    ...                                                              │
│    💡 **Các đề xuất cụ thể:**                                       │
│    1. Recommendation 1                                              │
│    📈 Độ tin cậy: 85%                                               │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 8. Save assistant message                                           │
│    {                                                                │
│      role: 'assistant',                                             │
│      answer: formattedResponse,                                     │
│      data: combinedData,                                            │
│      sql: allSQLs.join('\n\n'),                                     │
│      chart: primaryChart,                                           │
│      metadata: {                                                    │
│        isStrategicAnalysis: true,                                   │
│        queryCount: 3,                                               │
│        confidence: 0.85,                                            │
│        recommendations: [...],                                      │
│        charts: [chart1, chart2, chart3]                             │
│      }                                                              │
│    }                                                                │
└─────────────────────────────────────────────────────────────────────┘
```


### 7.4 Flow: Generate Report

```
┌─────────────────────────────────────────────────────────────────────┐
│ POST /api/analysis/sessions/66/reports                              │
│ Body: { reportType: "detailed" }                                    │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 1. ReportGeneratorService.generateReport()                          │
│    - Validate session exists                                        │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 2. Gather data                                                      │
│    a. getSessionOverview() → session, columns, overview             │
│    b. getInsights() → auto-detected insights                        │
│    c. getChatHistory() → last 10 user questions                     │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 3. Prepare AIReportInput                                            │
│    {                                                                │
│      sessionName, datasetName,                                      │
│      totalRows, totalColumns,                                       │
│      completeness, qualityScore,                                    │
│      columns: [{ name, type, nullPercentage, uniqueCount, ... }],   │
│      insights: [{ type, title, description, severity }],            │
│      chatHistory: [{ question, resultCount }]                       │
│    }                                                                │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 4. generateAIReport() → Groq AI                                     │
│    Output: {                                                        │
│      executiveSummary: "Dataset gồm 10,000 dòng...",                │
│      keyFindings: ["Finding 1", "Finding 2", ...],                  │
│      dataQualityAnalysis: "Dữ liệu có độ hoàn thiện 95%...",        │
│      recommendations: [                                             │
│        { priority: "high", title, description, action }             │
│      ],                                                             │
│      suggestedQueries: ["Query 1", "Query 2"],                      │
│      conclusion: "Kết luận..."                                      │
│    }                                                                │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 5. buildSections() based on reportType                              │
│                                                                     │
│    Summary:                                                         │
│    - executive_summary, overview, insights, recommendations,        │
│      suggested_queries, conclusion                                  │
│                                                                     │
│    Detailed (thêm):                                                 │
│    - data_quality, columns (thống kê chi tiết)                      │
│                                                                     │
│    Executive:                                                       │
│    - executive_summary, overview, data_quality,                     │
│      recommendations, conclusion                                    │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ 6. Save report to DB                                                │
│    {                                                                │
│      session, reportType, title,                                    │
│      sections: [...],                                               │
│      format: 'json',                                                │
│      generatedAt: new Date()                                        │
│    }                                                                │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 8. API Endpoints

### 8.1 Session Management

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| POST | `/api/analysis/sessions` | `createSession` | Tạo session mới |
| GET | `/api/analysis/sessions` | `getUserSessions` | Danh sách sessions |
| GET | `/api/analysis/sessions/:id` | `getSession` | Chi tiết session |
| GET | `/api/analysis/sessions/:id/overview` | `getSessionOverview` | Overview + stats |
| GET | `/api/analysis/sessions/:id/columns` | `getColumns` | Column details |
| POST | `/api/analysis/sessions/:id/clean` | `applyDataCleaning` | Apply cleaning |
| DELETE | `/api/analysis/sessions/:id` | `closeSession` | Đóng session |

### 8.2 Chat

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| POST | `/api/analysis/sessions/:id/chat` | `sendMessage` | Gửi message |
| GET | `/api/analysis/sessions/:id/messages` | `getChatHistory` | Lịch sử chat |
| POST | `/api/analysis/sessions/:id/query` | `executeQuery` | Execute SQL |
| GET | `/api/analysis/sessions/:id/suggestions` | `getSuggestions` | Gợi ý câu hỏi |

### 8.3 Insights & Reports

| Method | Endpoint | Handler | Description |
|--------|----------|---------|-------------|
| POST | `/api/analysis/sessions/:id/insights/generate` | `generateInsights` | Generate insights |
| GET | `/api/analysis/sessions/:id/insights` | `getInsights` | Lấy insights |
| POST | `/api/analysis/sessions/:id/reports` | `generateReport` | Tạo report |
| GET | `/api/analysis/sessions/:id/reports` | `getReports` | Danh sách reports |
| GET | `/api/analysis/reports/:reportId` | `getReport` | Chi tiết report |
| GET | `/api/analysis/reports/:reportId/export/:format` | `exportReport` | Export report |

---

## 9. Sử dụng

### 9.1 Tạo session và chat

```typescript
// 1. Tạo session
const session = await analysisSessionService.createSession({
  userId: 1,
  datasetId: 123,
  sessionName: "Sales Analysis"
});

// 2. Gửi message
const response = await chatbotService.sendMessage({
  sessionId: session.id,
  message: "Top 10 khách hàng có doanh thu cao nhất",
  userId: 1
});

// 3. Response
console.log(response.answer);     // Text response
console.log(response.data);       // Query results
console.log(response.sql);        // SQL executed
console.log(response.chart);      // Chart recommendation
```

### 9.2 Lấy gợi ý câu hỏi

```typescript
// Tất cả suggestions
const all = await chatbotService.suggestQueries(sessionId);

// Chỉ câu hỏi dễ
const easy = await chatbotService.suggestQueries(sessionId, 'easy');

// Response
{
  byDifficulty: {
    easy: [{ question, description, difficulty, category }],
    medium: [...],
    hard: [...],
    expert: [...]
  },
  total: 12
}
```

### 9.3 Tạo report

```typescript
// Generate detailed report
const report = await reportService.generateReport(sessionId, 'detailed');

// Export to JSON
const json = await reportService.exportToJSON(report.id);
```
