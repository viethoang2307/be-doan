# Analysis System Database Schema

## 📊 Overview

Database schema cho hệ thống phân tích dữ liệu với chatbot AI. Hệ thống cho phép users tạo analysis sessions từ datasets, chat với AI để query data, và tự động generate insights & reports.

## 🗄️ Tables

### 1. **analysis_sessions** (Core session management)

Quản lý các phiên phân tích dữ liệu.

```typescript
{
  id: number (PK)
  user_id: number (FK → users)
  dataset_id: number (FK → datasets)
  session_name: string
  status: 'initializing' | 'ready' | 'analyzing' | 'error' | 'closed'
  
  // DuckDB metadata
  duckdb_table_name: string (unique)  // e.g., "session_123"
  duckdb_cleaned_table: string | null // e.g., "session_123_cleaned"
  
  // Dataset statistics (cached)
  total_rows: number
  total_columns: number
  file_size_bytes: bigint
  data_loaded_at: timestamp
  
  // Cleaning state
  is_cleaned: boolean
  cleaning_options: jsonb
  cleaned_at: timestamp | null
  
  last_activity_at: timestamp
  created_at: timestamp
  updated_at: timestamp
  deleted_at: timestamp | null
}
```

**Relationships:**
- `user_id` → `users.id` (ManyToOne)
- `dataset_id` → `datasets.id` (ManyToOne)
- OneToMany: `session_columns`, `chat_messages`, `analysis_insights`, `analysis_reports`, `saved_queries`

---

### 2. **session_columns** (Column metadata & statistics)

Lưu thông tin chi tiết và thống kê của từng cột trong dataset.

```typescript
{
  id: number (PK)
  session_id: number (FK → analysis_sessions)
  column_name: string
  column_index: number
  data_type: string  // 'VARCHAR', 'INTEGER', 'DOUBLE', 'DATE', etc.
  
  // Statistics
  null_count: number
  null_percentage: number
  unique_count: number
  
  // Numeric stats (if applicable)
  min_value: number | null
  max_value: number | null
  mean_value: number | null
  median_value: number | null
  std_dev: number | null
  
  // String stats (if applicable)
  min_length: number | null
  max_length: number | null
  avg_length: number | null
  
  // Sample values
  sample_values: jsonb  // Array of 5-10 sample values
  
  created_at: timestamp
  updated_at: timestamp
  deleted_at: timestamp | null
}
```

**Relationships:**
- `session_id` → `analysis_sessions.id` (ManyToOne)

---

### 3. **chat_messages** (Chat history)

Lưu lịch sử chat giữa user và AI assistant.

```typescript
{
  id: number (PK)
  session_id: number (FK → analysis_sessions)
  role: 'user' | 'assistant' | 'system'
  content: text
  
  // Query metadata
  sql_query: text | null
  query_result_preview: jsonb | null  // First 100 rows
  query_result_count: number | null
  execution_time_ms: number | null
  
  // Visualization data
  chart_type: string | null  // 'bar', 'line', 'pie', 'scatter', 'table'
  chart_data: jsonb | null   // Data formatted for charts
  chart_config: jsonb | null // Chart configuration
  
  created_at: timestamp
  updated_at: timestamp
  deleted_at: timestamp | null
}
```

**Relationships:**
- `session_id` → `analysis_sessions.id` (ManyToOne)

**Example chart_data:**
```json
{
  "labels": ["Category A", "Category B", "Category C"],
  "datasets": [{
    "label": "Sales",
    "data": [100, 200, 150]
  }]
}
```

---

### 4. **analysis_insights** (Auto-generated insights)

Lưu các insights được AI tự động phát hiện hoặc user tạo.

```typescript
{
  id: number (PK)
  session_id: number (FK → analysis_sessions)
  insight_type: 'summary' | 'correlation' | 'distribution' | 'outlier' | 'trend' | 'missing_data' | 'custom'
  category: 'data_quality' | 'statistics' | 'patterns' | 'recommendations'
  
  title: string
  description: text
  severity: 'info' | 'warning' | 'critical'
  
  // Supporting data
  sql_query: text | null
  affected_columns: string[]
  metrics: jsonb  // Key metrics related to insight
  
  // Visualization
  visualization_type: string | null
  visualization_data: jsonb | null
  
  is_auto_generated: boolean
  created_at: timestamp
  updated_at: timestamp
  deleted_at: timestamp | null
}
```

**Relationships:**
- `session_id` → `analysis_sessions.id` (ManyToOne)

**Example insights:**
```json
{
  "insight_type": "missing_data",
  "category": "data_quality",
  "title": "High Missing Values in Email Column",
  "description": "Column 'email' has 15% missing values (1500 out of 10000 rows)",
  "severity": "warning",
  "affected_columns": ["email"],
  "metrics": {
    "missing_count": 1500,
    "percentage": 15.0,
    "total_rows": 10000
  }
}
```

---

### 5. **analysis_reports** (Generated reports)

Lưu các báo cáo được tự động generate.

```typescript
{
  id: number (PK)
  session_id: number (FK → analysis_sessions)
  report_type: 'summary' | 'detailed' | 'custom'
  title: string
  
  // Report content
  sections: jsonb  // Array of report sections
  
  // Export options
  format: 'json' | 'pdf' | 'html'
  file_url: string | null  // If exported to file
  
  generated_at: timestamp
  created_at: timestamp
  updated_at: timestamp
  deleted_at: timestamp | null
}
```

**Relationships:**
- `session_id` → `analysis_sessions.id` (ManyToOne)

**Example sections:**
```json
[
  {
    "type": "overview",
    "title": "Dataset Overview",
    "content": {
      "total_rows": 10000,
      "total_columns": 15,
      "file_size": "2.5 MB",
      "date_range": "2024-01-01 to 2024-12-31"
    }
  },
  {
    "type": "statistics",
    "title": "Statistical Summary",
    "charts": [...],
    "tables": [...]
  },
  {
    "type": "insights",
    "title": "Key Findings",
    "insights": [...]
  }
]
```

---

### 6. **saved_queries** (User saved queries)

Lưu các SQL queries mà user muốn save để reuse.

```typescript
{
  id: number (PK)
  session_id: number (FK → analysis_sessions)
  user_id: number (FK → users)
  query_name: string
  sql_query: text
  description: text | null
  
  // Execution stats
  last_executed_at: timestamp | null
  execution_count: number
  avg_execution_time_ms: number | null
  
  created_at: timestamp
  updated_at: timestamp
  deleted_at: timestamp | null
}
```

**Relationships:**
- `session_id` → `analysis_sessions.id` (ManyToOne)
- `user_id` → `users.id` (ManyToOne)

---

## 🔗 Entity Relationships Diagram

```
users (1) ──────────→ (N) analysis_sessions
                           ↓
datasets (1) ────────→ (N) analysis_sessions
                           ↓
                           ├──→ (N) session_columns
                           ├──→ (N) chat_messages
                           ├──→ (N) analysis_insights
                           ├──→ (N) analysis_reports
                           └──→ (N) saved_queries
                                    ↑
users (1) ──────────────────────────┘
```

## 📝 Key Design Decisions

### 1. **Session-based Architecture**
- Mỗi analysis session là một phiên làm việc độc lập
- User có thể có nhiều sessions cùng lúc
- Mỗi session có DuckDB table riêng (isolated data)

### 2. **Column Statistics Caching**
- Statistics được compute một lần và cache trong `session_columns`
- Giảm overhead khi user query thông tin cột nhiều lần
- Update khi apply data cleaning

### 3. **Chat History with Query Context**
- Mỗi message lưu kèm SQL query và result preview
- Support visualization data ngay trong message
- Dễ dàng replay hoặc review lại queries

### 4. **Auto-generated Insights**
- AI tự động phát hiện patterns, anomalies, correlations
- Categorized theo severity và type
- Support visualization data

### 5. **Flexible Reporting**
- Report structure lưu dạng JSONB (flexible schema)
- Support multiple export formats
- Can include charts, tables, insights

### 6. **Saved Queries with Stats**
- Track execution count và performance
- Help users identify frequently used queries
- Optimize slow queries

## 🚀 Usage Flow

### 1. Create Analysis Session
```typescript
// User chọn dataset
const session = await createSession({
  userId: 1,
  datasetId: 123,
  sessionName: "Sales Analysis Q4 2024"
})
// → Creates analysis_sessions record
// → Loads data from GCS into DuckDB
// → Computes column statistics
// → Status: 'ready'
```

### 2. Query Data via Chat
```typescript
// User: "Show top 10 customers by revenue"
const message = await sendMessage(sessionId, userMessage)
// → AI generates SQL
// → Executes query on DuckDB table
// → Detects chart type (bar chart)
// → Saves to chat_messages with chart_data
```

### 3. Auto-generate Insights
```typescript
const insights = await generateInsights(sessionId)
// → Analyzes data quality
// → Finds correlations
// → Detects outliers
// → Identifies trends
// → Saves to analysis_insights
```

### 4. Generate Report
```typescript
const report = await generateReport(sessionId, 'detailed')
// → Compiles overview, statistics, insights
// → Generates visualizations
// → Saves to analysis_reports
// → Returns export URLs
```

## 📊 Indexes (Recommended)

```sql
-- Performance indexes
CREATE INDEX idx_analysis_sessions_user ON analysis_sessions(user_id);
CREATE INDEX idx_analysis_sessions_dataset ON analysis_sessions(dataset_id);
CREATE INDEX idx_analysis_sessions_status ON analysis_sessions(status);
CREATE INDEX idx_chat_messages_session ON chat_messages(session_id);
CREATE INDEX idx_session_columns_session ON session_columns(session_id);
CREATE INDEX idx_analysis_insights_session ON analysis_insights(session_id);
CREATE INDEX idx_saved_queries_session ON saved_queries(session_id);
CREATE INDEX idx_saved_queries_user ON saved_queries(user_id);
```

## 🔒 Data Cleanup

Khi session bị xóa (soft delete):
- Cascade soft delete: messages, insights, reports, saved_queries
- DuckDB tables cần cleanup manually (background job)
- Storage objects (GCS) không bị xóa (thuộc dataset)

## 📈 Future Enhancements

1. **Collaboration**: Share sessions với other users
2. **Versioning**: Track changes to queries và insights
3. **Scheduling**: Auto-generate reports theo schedule
4. **Alerts**: Notify khi detect critical insights
5. **Export**: Export entire session (data + queries + insights)
