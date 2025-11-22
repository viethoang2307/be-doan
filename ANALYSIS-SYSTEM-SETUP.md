# Analysis System Setup Summary

## ✅ Completed: Database Schema & Entities

### 📦 Created Files

#### **Entities** (6 files)
1. `src/models/entity/analysisSession.entity.ts` - Core session management
2. `src/models/entity/sessionColumn.entity.ts` - Column statistics
3. `src/models/entity/chatMessage.entity.ts` - Chat history
4. `src/models/entity/analysisInsight.entity.ts` - Auto-generated insights
5. `src/models/entity/analysisReport.entity.ts` - Generated reports
6. `src/models/entity/savedQuery.entity.ts` - User saved queries

#### **Repositories** (7 files)
1. `src/repository/analysisRepo/analysisSession.repository.ts`
2. `src/repository/analysisRepo/sessionColumn.repository.ts`
3. `src/repository/analysisRepo/chatMessage.repository.ts`
4. `src/repository/analysisRepo/analysisInsight.repository.ts`
5. `src/repository/analysisRepo/analysisReport.repository.ts`
6. `src/repository/analysisRepo/savedQuery.repository.ts`
7. `src/repository/analysisRepo/index.ts` - Barrel export

#### **Documentation**
- `src/module/analyzeChatbot/DATABASE-SCHEMA.md` - Complete schema documentation

---

## 🗄️ Database Tables

### 1. **analysis_sessions**
- Manages analysis sessions
- Links to users and datasets
- Tracks DuckDB table names
- Stores cleaning state and statistics

### 2. **session_columns**
- Column metadata for each session
- Statistical analysis (min, max, mean, median, std_dev)
- Null counts and unique values
- Sample values for preview

### 3. **chat_messages**
- Chat history between user and AI
- SQL queries and execution results
- Visualization data (chart_type, chart_data, chart_config)
- Query performance metrics

### 4. **analysis_insights**
- Auto-generated insights
- Categories: data_quality, statistics, patterns, recommendations
- Severity levels: info, warning, critical
- Visualization support

### 5. **analysis_reports**
- Generated reports (summary, detailed, custom)
- Flexible JSONB sections
- Export formats: json, pdf, html
- File URLs for downloads

### 6. **saved_queries**
- User-saved SQL queries
- Execution statistics
- Performance tracking

---

## 🔗 Relationships

```
users ──→ analysis_sessions ──→ datasets
           ↓
           ├──→ session_columns
           ├──→ chat_messages
           ├──→ analysis_insights
           ├──→ analysis_reports
           └──→ saved_queries ──→ users
```

---

## 🚀 Next Steps

### Phase 2: Core Services (Priority)

1. **AnalysisSessionService**
   - `createSession()` - Create session and load data from GCS
   - `loadDataFromGCS()` - Download CSV from GCS URI and load into DuckDB
   - `computeColumnStatistics()` - Calculate stats for all columns
   - `applyDataCleaning()` - Apply cleaning options
   - `getSessionOverview()` - Get cached statistics

2. **GCS Data Loader**
   - Download file from GCS URI
   - Stream to DuckDB
   - Handle large files efficiently
   - Cleanup temp files

3. **Column Statistics Computer**
   - Detect data types
   - Calculate numeric stats (min, max, mean, median, std_dev)
   - Calculate string stats (length stats)
   - Get sample values
   - Count nulls and uniques

### Phase 3: Chat & Query

4. **ChatbotAnalysisService**
   - `sendMessage()` - Process user message
   - `executeQuery()` - Run SQL on DuckDB
   - `naturalLanguageToSQL()` - Convert question to SQL
   - `getChatHistory()` - Retrieve messages

5. **VisualizationService**
   - `detectChartType()` - Auto-detect best chart
   - `formatForBarChart()` - Format data for bar charts
   - `formatForLineChart()` - Format data for line charts
   - `formatForPieChart()` - Format data for pie charts
   - `generateChartConfig()` - Create chart configuration

### Phase 4: Insights & Reports

6. **InsightGeneratorService**
   - `generateAllInsights()` - Run all insight generators
   - `detectDataQualityIssues()` - Find missing data, duplicates
   - `findCorrelations()` - Detect correlations between columns
   - `detectOutliers()` - Find statistical outliers
   - `analyzeMissingData()` - Analyze null patterns

7. **ReportGeneratorService**
   - `generateSummaryReport()` - Quick overview report
   - `generateDetailedReport()` - Full analysis report
   - `exportToPDF()` - Export to PDF
   - `exportToHTML()` - Export to HTML

### Phase 5: API Layer

8. **AnalysisController**
   - Session management endpoints
   - Chat endpoints
   - Query execution endpoints
   - Insights endpoints
   - Reports endpoints

9. **Routes & Middleware**
   - Authentication
   - Authorization (user owns session)
   - Rate limiting
   - Error handling

---

## 📋 API Endpoints (Planned)

```typescript
// Sessions
POST   /api/analysis/sessions
GET    /api/analysis/sessions
GET    /api/analysis/sessions/:id
DELETE /api/analysis/sessions/:id
POST   /api/analysis/sessions/:id/clean

// Statistics
GET    /api/analysis/sessions/:id/overview
GET    /api/analysis/sessions/:id/columns
GET    /api/analysis/sessions/:id/columns/:name

// Chat
POST   /api/analysis/sessions/:id/chat
GET    /api/analysis/sessions/:id/messages
POST   /api/analysis/sessions/:id/query

// Insights
POST   /api/analysis/sessions/:id/insights/generate
GET    /api/analysis/sessions/:id/insights

// Reports
POST   /api/analysis/sessions/:id/reports
GET    /api/analysis/sessions/:id/reports
GET    /api/analysis/reports/:id/export/:format

// Saved Queries
POST   /api/analysis/sessions/:id/queries
GET    /api/analysis/sessions/:id/queries
POST   /api/analysis/queries/:id/execute
```

---

## 🔧 Technical Stack

- **Database**: PostgreSQL (metadata) + DuckDB (data analysis)
- **ORM**: TypeORM
- **Storage**: Google Cloud Storage (GCS)
- **AI**: OpenAI GPT / Groq (natural language to SQL)
- **Data Cleaning**: Custom DuckDB-based cleaner
- **Visualization**: Chart.js compatible format

---

## 📊 Database Migration

TypeORM synchronize is enabled, so tables will be auto-created on app start.

To manually create tables:
```bash
npm run typeorm migration:generate -- -n CreateAnalysisTables
npm run typeorm migration:run
```

---

## ✅ Verification

Check if entities are loaded:
```bash
npm run dev
```

Look for logs:
```
[TypeORM] Entity AnalysisSessionEntity loaded
[TypeORM] Entity SessionColumnEntity loaded
[TypeORM] Entity ChatMessageEntity loaded
[TypeORM] Entity AnalysisInsightEntity loaded
[TypeORM] Entity AnalysisReportEntity loaded
[TypeORM] Entity SavedQueryEntity loaded
```

Check database:
```sql
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name LIKE 'analysis_%' OR table_name LIKE '%_messages' OR table_name LIKE 'saved_%' OR table_name LIKE 'session_%';
```

Expected tables:
- `analysis_sessions`
- `session_columns`
- `chat_messages`
- `analysis_insights`
- `analysis_reports`
- `saved_queries`

---

## 🎯 Current Status

✅ **Phase 1 Complete**: Database schema and entities created
⏳ **Phase 2 Next**: Implement AnalysisSessionService
⏳ **Phase 3**: Implement ChatbotAnalysisService
⏳ **Phase 4**: Implement InsightGeneratorService & ReportGeneratorService
⏳ **Phase 5**: Create API endpoints

---

## 📝 Notes

1. **Circular Dependencies**: Resolved using lazy loading in AnalysisSessionEntity
2. **JSONB Fields**: Used for flexible data structures (chart_data, sections, metrics)
3. **Soft Deletes**: All entities extend BaseEntity with deletedAt
4. **Indexes**: Recommended indexes documented in DATABASE-SCHEMA.md
5. **Data Isolation**: Each session has unique DuckDB table name
