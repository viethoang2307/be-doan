# Guide ôn lại Chatbot phân tích dữ liệu

Tài liệu này được viết lại từ code hiện tại của repo. Source of truth là code trong `src/`; các tài liệu cũ như `ARCHITECTURE.md`, `API-SPEC.md`, `DATABASE-SCHEMA.md` mô tả ý tưởng rộng hơn và có một vài phần chưa khớp với route đang mount.

## 1. Nói trong 30 giây

Đây không phải chatbot hỏi đáp kiến thức chung. Đây là **data analytics chatbot**: user chọn một dataset CSV, hệ thống tạo một analysis session, load dữ liệu từ Google Cloud Storage vào DuckDB, đọc schema và thống kê cột, sau đó cho phép user hỏi bằng tiếng Việt/Anh.

Với câu hỏi dữ liệu, hệ thống đi theo pipeline:

`message -> intent classifier -> NL2SQL -> SQL guard -> DuckDB -> chart recommendation -> response -> PostgreSQL chat history`

Có ba loại dữ liệu được tách ra:

- **GCS**: file CSV gốc.
- **DuckDB**: bảng phân tích thực tế, ví dụ `session_1712345678901`, và các bảng clean trung gian.
- **PostgreSQL**: metadata, session, column statistics, chat history, insight, report.

Groq/Llama được dùng cho NL2SQL, chart recommendation, conversational response, strategic reasoning và report. Local embedding model `Xenova/all-MiniLM-L6-v2` được dùng để phân loại intent nhanh.

## 2. Kiến trúc tổng thể

```mermaid
flowchart TD
    FE[Frontend] --> AUTH[authenticateToken]
    AUTH --> CTRL[AnalysisController]
    CTRL --> ROUTER[Analysis routes]

    CTRL --> SESSION[AnalysisSessionService]
    CTRL --> CHAT[ChatbotAnalysisService]
    CTRL --> REPORT[ReportGeneratorService]

    SESSION --> PG[(PostgreSQL)]
    SESSION --> GCS[GCS: raw CSV]
    SESSION --> DUCK[(Shared DuckDB)]
    SESSION --> CLEAN[DataCleaner]
    CLEAN --> DUCK

    CHAT --> INTENT[Embedding intent classifier]
    CHAT --> NL2SQL[Groq NL2SQL]
    CHAT --> GUARD[SQL Guard]
    GUARD --> DUCK
    CHAT --> CHART[Groq chart recommendation]
    CHAT --> RESP[Local response / conversational response]
    CHAT --> PG

    REPORT --> INSIGHT[InsightGeneratorService]
    REPORT --> REPORTAI[Groq report AI]
    REPORT --> PG
```

### Vai trò của từng khối

| Khối | Nhiệm vụ | Công nghệ/code chính |
|---|---|---|
| API | Nhận request, auth, format response | Express, `analysis.route.ts`, `analysis.controller.ts` |
| Session | Tạo phiên và nạp dataset | `analysis-session.service.ts` |
| Storage | Giữ file gốc | GCS, `gcs.config.ts`, `storage_objects` |
| Analytical engine | Query/clean/aggregate dữ liệu | DuckDB |
| Metadata DB | Lưu state và lịch sử | PostgreSQL + TypeORM |
| Intent | Phân biệt query/help/greeting/... | Embedding + cosine similarity |
| NL2SQL | Chuyển tiếng tự nhiên thành DuckDB SQL | Groq `llama-3.3-70b-versatile` |
| Reasoning | Câu hỏi business cần nhiều query | `strategic-reasoning.service.ts` |
| Visualization | Chọn chart và trục | `chart-recommendation.service.ts` |
| Report | Gom overview/insights/chat thành báo cáo | `report-generator.service.ts` |

## 3. Luồng chạy thật

### 3.1. Upload dataset trước khi chat

Luồng upload nằm ngoài module chatbot nhưng chatbot phụ thuộc vào nó:

1. `POST /api/datasets` đi qua `datasetUpload` và `DatasetController.createDataset`.
2. `DatasetService` upload file lên GCS.
3. PostgreSQL lưu `datasets` và `storage_objects`.
4. `storage_objects.fileType = 'dataset'` là file mà analysis session sẽ đọc.

Điểm quan trọng: chatbot không đọc file trực tiếp từ PostgreSQL. PostgreSQL chỉ giữ URI như `gs://bucket/path/file.csv`.

### 3.2. Tạo analysis session

Endpoint thật: `POST /api/analysis/sessions`.

`AnalysisController.createSession` lấy `req.user.id`, `datasetId`, `sessionName`, rồi gọi `AnalysisSessionService.createSession`.

Trong service:

1. Kiểm tra user tồn tại.
2. Kiểm tra dataset và relation `storageObjects`.
3. Chọn storage object có `fileType === 'dataset'`.
4. Chỉ cho CSV: kiểm tra MIME type hoặc phần mở rộng `.csv`.
5. Tạo tên bảng DuckDB duy nhất: `session_${Date.now()}`.
6. Insert `analysis_sessions` với status `initializing`.
7. Trả session ngay; `initializeSession(...)` chạy background.

Background initialization:

1. Parse `gs://bucket/path`.
2. Download file về temp directory.
3. DuckDB chạy `CREATE TABLE session_x AS SELECT * FROM read_csv_auto(...)`.
4. Đếm row/column và update session.
5. Nếu có cleaning options thì tạo các bảng `clean_*` trung gian.
6. Chạy `DESCRIBE activeTable`.
7. Tính null count, null %, unique count, min/max/mean/median/stddev hoặc string length.
8. Lưu từng column vào `session_columns`.
9. Chuyển status thành `ready`; nếu lỗi thì `error`.

Lưu ý với API hiện tại: `AnalysisController.createSession` mới forward `datasetId` và `sessionName`; `autoClean`/`cleaningOptions` có trong interface/service nhưng chưa được lấy từ body để forward qua route. Muốn bật cleaning từ HTTP cần bổ sung phần mapping này và endpoint apply cleaning.

### 3.3. Gửi một câu hỏi bình thường

Ví dụ: `Tổng doanh thu theo tháng là bao nhiêu?`

1. Auth middleware xác thực JWT.
2. Controller kiểm tra `sessionId` và `message`.
3. Service lấy session; chỉ cho chat khi status là `ready` hoặc `analyzing`.
4. Lưu message của user vào `chat_messages`.
5. Đổi session thành `analyzing`.
6. Lấy column metadata từ `session_columns`.
7. `classifyIntent` tạo embedding câu hỏi, so với centroid của các intent.
8. Với intent `query`, service dựng schema gồm table name + columns.
9. Code có ý định lấy 10 message gần nhất làm conversation context; tuy nhiên `getChatHistory` đang `ORDER BY createdAt ASC` rồi `take: 10`, nên thực tế có thể lấy 10 message cũ nhất. Đây là điểm cần kiểm tra/sửa nếu follow-up conversation là requirement.
10. Groq sinh JSON `{ status, sql, explanation, confidence }`.
11. Nếu confidence < 0.7 hoặc LLM trả clarification thì hỏi lại user.
12. `validateSQL` bắt buộc query bắt đầu bằng `SELECT` hoặc `WITH`, chặn pattern nguy hiểm và kiểm tra table được phép.
13. DuckDB chạy query trên active table.
14. Nếu có nhiều dòng, chart service gửi sample tối đa 10 dòng cho Groq để chọn loại chart.
15. Backend tạo text response, sanitize BigInt, lưu assistant message.
16. Controller giới hạn preview 10 dòng và chart data 20 dòng trước khi trả frontend.
17. Session quay lại `ready`.

### 3.4. Câu hỏi metadata/help/greeting/off-topic

Các intent khác `query` và `strategic`, nếu confidence > 0.70, đi vào `handleNonQueryIntent`.

Service lấy overview + schema, rồi gọi `generateConversationalResponse`. LLM được truyền context dataset, số dòng, số cột và loại cột; không cần chạy SQL. Kết quả vẫn được lưu thành assistant message.

### 3.5. Câu hỏi strategic

Ví dụ: `Tại sao doanh thu giảm và nên làm gì?`

1. Regex trong `isStrategicQuestion` bắt các từ khóa như `tại sao`, `đề xuất`, `chiến lược`, `xu hướng`, `dự đoán`.
2. `decomposeQuestion` gọi Groq để tách thành nhiều sub-query.
3. Service chạy từng sub-query tuần tự.
4. Một query lỗi không làm toàn bộ pipeline dừng; query đó được ghi với data rỗng.
5. `generateStrategicAnalysis` nhận question gốc + kết quả các query và sinh summary, insights, strategy, recommendations, confidence.
6. Với mỗi kết quả có data, hệ thống tạo chart; chart đầu tiên là chart chính, toàn bộ charts nằm trong metadata.
7. Lưu toàn bộ SQL nối với nhau và lưu metadata `isStrategicAnalysis`, `queryCount`, `recommendations`, `charts`.

### 3.6. Generate report

Endpoint thật: `POST /api/analysis/sessions/:id/reports`.

`ReportGeneratorService` gom:

- session overview;
- column statistics;
- các insight đã tồn tại trong DB;
- 10 câu hỏi gần nhất của user.

Sau đó `report-ai.service.ts` gọi Groq tạo executive summary, key findings, data quality analysis, recommendations, suggested queries và conclusion. `buildSections` đóng gói thành JSON sections rồi lưu vào `analysis_reports`.

Lưu ý: `generateReport` không tự gọi `generateAllInsights`; nếu chưa có insight từ luồng khác thì report có thể không có insight. Route insight cũng chưa được mount trong `analysis.route.ts` hiện tại.

## 4. API đang mount thật

| Method | Endpoint | Chức năng |
|---|---|---|
| POST | `/api/analysis/sessions` | Tạo session |
| GET | `/api/analysis/sessions` | Danh sách session của user hiện tại |
| GET | `/api/analysis/sessions/:id` | Chi tiết session |
| GET | `/api/analysis/sessions/:id/overview` | Overview + data quality |
| GET | `/api/analysis/sessions/:id/columns` | Column statistics |
| DELETE | `/api/analysis/sessions/:id` | Đóng/soft-delete session |
| POST | `/api/analysis/sessions/:id/chat` | Chat với AI |
| GET | `/api/analysis/sessions/:id/messages` | Chat history |
| GET | `/api/analysis/sessions/:id/suggestions` | Gợi ý câu hỏi |
| POST | `/api/analysis/sessions/:id/reports` | Generate report |
| GET | `/api/analysis/sessions/:id/reports` | Danh sách report |
| GET | `/api/analysis/reports/:reportId` | Chi tiết report |
| GET | `/api/analysis/reports/:reportId/export/:format` | Hiện chỉ export JSON |

Các chức năng có service nhưng **chưa có route thật**: apply cleaning, execute SQL trực tiếp, generate/get/delete insight, saved query. Một số docs/tests cũ vẫn liệt kê chúng như đã có.

## 5. Map từng file

### 5.1. Entry point/API

| File | Vai trò cần nhớ | Câu hỏi phỏng vấn nên tự trả lời |
|---|---|---|
| `src/app.ts` | Mount route, init GCS, shared DuckDB, NL2SQL, embeddings, connect PostgreSQL rồi listen server | Vì sao init AI chạy async? Khi nào nên fail-fast thay vì cho app chạy tiếp? |
| `src/middleware/auth.middleware.ts` | Verify Bearer JWT, lookup user, gắn `req.user` | Authentication khác authorization thế nào? Vì sao có token nhưng vẫn phải query user? |
| `src/config/gcs.config.ts` | Singleton config cho GCS, upload/delete file, tạo `gs://` URI | Vì sao file nên ở object storage thay vì Postgres? Signed URL dùng để làm gì? |
| `src/module/analyzeChatbot/routes/analysis.route.ts` | Khai báo endpoint và gắn auth/controller | Controller có nên chứa business logic không? Route nào hiện thiếu so với docs? |
| `src/module/analyzeChatbot/controllers/analysis.controller.ts` | Parse request, gọi service, format response/preview | Vì sao phải giới hạn chart 20 dòng? Lỗi nên trả HTTP status nào? |
| `controllers/index.ts`, `routes/index.ts` | Re-export module | Barrel export có lợi/hại gì? |

### 5.2. Session và data preparation

| File | Vai trò cần nhớ | Câu hỏi phỏng vấn |
|---|---|---|
| `services/analysis-session.service.ts` | Tạo session, GCS -> temp -> DuckDB, cleaning, stats, overview, close | Vì sao trả session `initializing` trước? Làm sao xử lý retry/idempotency? Làm sao cleanup DuckDB table? |
| `cleaning/data-cleaner.ts` | Tạo bảng clean theo từng bước: remove empty/null, trim, fill, distinct, standardize | Clean theo immutable tables có trade-off gì? `removeOutliers` và `fixDataTypes` đã hoàn chỉnh chưa? |
| `cleaning/index.ts` | Export cleaner | Vì sao tách cleaning khỏi session service? |
| `database/duckdb-shared.ts` | Singleton DuckDB persistent file, chống race khi init | Singleton có an toàn khi chạy nhiều process/container không? Table name collision xử lý ra sao? |
| `database/duckdb-executor.ts` | Connection, timeout, retry, exec/all, safeQuery, Parquet helper | Vì sao phải timeout? `safeQuery` có thực sự chạy read-only transaction không? |
| `database/index.ts` | Export DuckDB executor/type | Public API của module nên export những gì? |

### 5.3. AI layer

| File | Vai trò cần nhớ | Câu hỏi phỏng vấn |
|---|---|---|
| `ai/embedding-intent-classifier.service.ts` | Embedding câu hỏi, centroid từng intent, cosine similarity, confidence threshold | Vì sao dùng embedding thay vì gọi LLM cho intent? Centroid classifier có hạn chế gì? |
| `ai/intent-samples.json` | Training examples cho intent | Thêm intent mới cần thay đổi những đâu? Làm sao đo accuracy? |
| `ai/nl2sql.service.ts` | Dựng schema prompt, gọi Groq JSON mode, cache 30 phút, retry | Schema prompt chống hallucination thế nào? Cache key có đủ an toàn khi schema đổi không? |
| `ai/sql-guard.service.ts` | Chặn non-SELECT, dangerous pattern, table ngoài allow-list | Regex validation có đủ làm security boundary không? Nên dùng parser/DB read-only/user sandbox thế nào? |
| `ai/strategic-reasoning.service.ts` | Detect strategic, decompose nhiều query, reasoning, format response | Nếu một sub-query fail thì sao? LLM đang dựa trên raw data hay tự bịa? |
| `ai/chart-recommendation.service.ts` | Detect type từ sample, gọi Groq chọn chart, validate axes/type/confidence | Tại sao chỉ gửi sample 10 dòng? Khi nào chart recommendation sai? |
| `ai/conversational-response.service.ts` | Trả lời metadata/help/greeting/off-topic dựa trên context | Làm sao đảm bảo LLM không bịa dataset info? Fallback dùng khi nào? |
| `ai/response-generator.service.ts` | Local response cho result nhỏ, LLM response cho result lớn, formatting/insights | Khi nào không cần gọi LLM? Vì sao nên format kết quả deterministic? |
| `ai/query-suggestions.service.ts` | Sinh câu hỏi gợi ý theo easy/medium/hard/expert | Suggestions dựa trên schema nào? Có cần validate SQL của suggestions không? |
| `ai/report-ai.service.ts` | AI content cho report, JSON parse, fallback rule-based | Nếu Groq down thì report còn dùng được không? Output LLM được validate thế nào? |
| `ai/index.ts` | Re-export AI service | Vì sao `embedding`, `strategic`, `conversation` không được export đầy đủ ở đây? |

### 5.4. Types/schema hỗ trợ

| File | Vai trò cần nhớ | Câu hỏi phỏng vấn |
|---|---|---|
| `interfaces/analysis.interface.ts` | Request, overview, column stats, query result, chart data | Vì sao cần interface riêng thay vì dùng `any`? Response chart gồm technical name và display label để làm gì? |
| `interfaces/chatbot.interface.ts` | Kiểu API/legacy chatbot session, QueryResponse, SchemaResponse | File này có còn khớp implementation không? Vì sao import `SQLiteExecutor` là dấu hiệu code cũ/incomplete? |
| `interfaces/index.ts` | Re-export interface | Barrel export có thể làm lộ type legacy không? |
| `schema/gcs-catalog.ts` | Catalog JSON trên GCS + LRU cache + signed URL | Catalog khác schema lấy từ `DESCRIBE` thế nào? Hiện file này có nằm trên luồng route chính không? |
| `schema/index.ts` | Re-export catalog API/type | Tại sao schema catalog tồn tại nhưng current session lại dùng `session_columns`? |
| `utils/index.ts` | Placeholder export | Có utility nào thực sự được module dùng không? |
| `module/analyzeChatbot/index.ts` | Public module exports | Module boundary nên export service hay chỉ interface/controller? |

### 5.5. Report/insight services

| File | Vai trò cần nhớ | Câu hỏi phỏng vấn |
|---|---|---|
| `services/insight-generator.service.ts` | Tạo missing-data, distribution, summary, outlier insights và lưu DB | Outlier hiện dùng CV, có phải IQR thật không? Insight có bị duplicate mỗi lần generate không? |
| `services/report-generator.service.ts` | Gom context, gọi AI report, build sections, lưu/export JSON | Vì sao report content dùng JSONB? `executive` đang map thành `summary` trong DB vì sao? |
| `services/chatbot-analysis.service.ts` | Orchestrator chính của chat, phân nhánh intent, query, chart, save message | Vì sao service này là orchestration layer? Làm sao tách nhỏ để test dễ hơn? |

### 5.6. Repository/entity/database

| File/nhóm | Vai trò cần nhớ | Câu hỏi phỏng vấn |
|---|---|---|
| `models/base.entity.ts` | id, created/updated/deleted timestamps, soft delete | Soft delete giúp gì? Query TypeORM có tự loại row `deleted_at` không? |
| `models/entity/analysisSession.entity.ts` | Root aggregate của một phiên phân tích | Vì sao session có cả `duckdbTableName` và `duckdbCleanedTable`? |
| `models/entity/sessionColumn.entity.ts` | Cached schema + stats từng column | Vì sao cache stats ở Postgres thay vì tính lại mỗi request? |
| `models/entity/chatMessage.entity.ts` | User/assistant message + SQL/data/chart/metadata | Vì sao dùng JSONB cho data/chart? Có nên lưu full result không? |
| `models/entity/analysisInsight.entity.ts` | Insight typed by type/category/severity + metrics/visualization | Field nào nên index? `simple-array` có hạn chế gì? |
| `models/entity/analysisReport.entity.ts` | Report sections JSONB và format/file URL | Export file có cần transaction/outbox không? |
| `models/entity/savedQuery.entity.ts` | Saved SQL + execution statistics; hiện chưa có API flow | Làm sao validate saved SQL trước khi chạy lại? |
| `models/entity/dataset.entity.ts` | Dataset metadata, owner, relations tới storage object | Dataset ownership và analysis session ownership liên quan thế nào? |
| `models/entity/storageObject.entity.ts` | GCS URI, MIME, size, fileType | Tại sao phải có `fileType` để phân biệt dataset/test/thumbnail? |
| `repository/analysisRepo/*.repository.ts` | TypeORM repository wrapper cho session/column/message/insight/report/saved query | Repository layer giúp service độc lập ORM thế nào? |
| `repository/data-source.ts` | PostgreSQL DataSource, entities, `synchronize: true` | Vì sao production không nên dùng `synchronize: true`? Migration hiện có được dùng không? |
| `repository/db.ts` | Initialize TypeORM và set UTF-8 | Nếu Postgres fail thì app nên exit hay retry? |

## 6. Database: học theo mô hình 3 tầng

### 6.1. PostgreSQL là metadata/state DB

```mermaid
erDiagram
    users ||--o{ datasets : creates
    users ||--o{ analysis_sessions : owns
    datasets ||--o{ storage_objects : contains
    datasets ||--o{ analysis_sessions : analyzed_in
    analysis_sessions ||--o{ session_columns : has
    analysis_sessions ||--o{ chat_messages : has
    analysis_sessions ||--o{ analysis_insights : has
    analysis_sessions ||--o{ analysis_reports : has
    analysis_sessions ||--o{ saved_queries : has
    users ||--o{ saved_queries : owns
```

### 6.2. Các bảng chính

#### `analysis_sessions`

Đây là bảng trung tâm. Nó nối `user` + `dataset` với bảng DuckDB:

- `status`: `initializing | ready | analyzing | error | closed`;
- `duckdb_table_name`: bảng gốc, unique;
- `duckdb_cleaned_table`: bảng đang được dùng sau cleaning;
- `total_rows`, `total_columns`, `file_size_bytes`: cache nhanh;
- `is_cleaned`, `cleaning_options`, `cleaned_at`: trạng thái preprocessing;
- `last_activity_at`: sort session gần đây.

#### `session_columns`

Một session có nhiều column. Mỗi record chứa schema và statistics: datatype, null count/percentage, unique count, numeric stats, string length và 5 sample values.

Đây là **schema cache** dùng để nhét context vào intent classifier, NL2SQL, chart và report.

#### `chat_messages`

Một session có nhiều message. `role` là `user | assistant | system`. Assistant query message có thể chứa:

- `answer/content`: câu trả lời;
- `data`: result rows đã sanitize;
- `sql`: SQL đã chạy;
- `executionTime`: ms;
- `chart`: chart chính;
- `metadata`: strategic flag, confidence, recommendations, nhiều chart.

#### `analysis_insights`

Lưu insight có type/category/severity, affected columns, metrics JSONB và visualization data. Insight generator hiện là rule-based/statistical, còn strategic analysis là flow riêng trong chat.

#### `analysis_reports`

Lưu report theo `sections JSONB`. Sections linh hoạt hơn một schema bảng cố định vì summary, column table, insight và recommendation có cấu trúc khác nhau.

#### `saved_queries`

Đã có entity/repository nhưng chưa có route/controller flow trong code hiện tại.

### 6.3. DuckDB là analytical DB

DuckDB mở file `process.env.DUCKDB_PATH || './data/analysis.duckdb'`. Mỗi session có bảng riêng để cô lập dữ liệu logic. Khi cleaning, code tạo nhiều bảng trung gian và lưu tên bảng cuối vào `duckdb_cleaned_table`.

Ví dụ:

```text
GCS: gs://bucket/sales.csv
Postgres: analysis_sessions.duckdb_table_name = session_123
DuckDB: session_123
Cleaning: clean_123_1 -> clean_123_2 -> clean_123_3
Postgres: duckdb_cleaned_table = clean_123_3
```

Lưu ý: session close chỉ soft-delete Postgres; code còn TODO cleanup các bảng DuckDB. Vì vậy persistent DuckDB có nguy cơ giữ rác lâu dài.

### 6.4. Các câu hỏi database phải thuộc

1. **Tại sao không query trực tiếp PostgreSQL?** Vì CSV người dùng upload là dữ liệu phân tích dạng bảng; DuckDB đọc/aggregate file nhanh, tách workload analytics khỏi OLTP metadata.
2. **Tại sao Postgres vẫn cần?** Để auth relation, session lifecycle, history, stats cache, insights và reports tồn tại bền vững.
3. **Consistency giữa Postgres và DuckDB xử lý thế nào?** Hiện là eventual consistency: tạo row Postgres trước, background load DuckDB sau; status thể hiện tiến trình.
4. **Nếu process chết giữa chừng?** Session có thể kẹt `initializing`; cần startup recovery/job retry/heartbeat.
5. **Nếu hai session cùng dataset?** Mỗi session tạo một bảng DuckDB riêng; đổi lại tốn storage/compute.
6. **Có cần index không?** Nên index FK `user_id`, `dataset_id`, `session_id`, `status`, `created_at`; chat history thường query theo `session_id + created_at`.
7. **JSONB có trade-off gì?** Linh hoạt và giữ chart/result/report, nhưng khó enforce schema, khó query/index sâu và dễ phình dữ liệu.
8. **Có transaction cho create session không?** Hiện insert session và background initialization tách nhau; cần transaction cho metadata, còn GCS/DuckDB nên dùng workflow/state machine vì không có distributed transaction.

## 7. Bộ câu hỏi phỏng vấn theo flow

### API/backend

**Hỏi:** Em mô tả request chat từ lúc vào server đến lúc trả response.

**Trả lời ngắn:** JWT -> controller validate -> service lưu user message -> classify intent -> query/strategic/non-query -> SQL guard -> DuckDB -> chart/response -> lưu assistant message -> format preview.

**Hỏi:** Controller và service phân chia trách nhiệm thế nào?

**Trả lời:** Controller chỉ parse input, gọi service và format HTTP response; service xử lý business flow và persistence. Không nên để prompt/SQL orchestration trong controller.

**Hỏi:** `userId` trong `sendMessage` có được dùng để authorize không?

**Trả lời:** Hiện request nhận `userId` nhưng `ChatbotAnalysisService` chưa dùng để kiểm tra owner. Đây là gap cần sửa: mọi read/chat/report phải verify `session.user.id === req.user.id` hoặc dùng policy guard.

### AI/NL2SQL

**Hỏi:** Vì sao tách intent classifier khỏi NL2SQL?

**Trả lời:** Greeting/help/metadata không cần tốn chi phí generate SQL; embedding nhanh và rẻ giúp route câu hỏi trước. NL2SQL chỉ dùng cho câu hỏi cần query.

**Hỏi:** NL2SQL chống SQL injection bằng cách nào?

**Trả lời:** Prompt yêu cầu SELECT/WITH, `validateSQL` chặn non-read query, dangerous patterns và table ngoài allow-list, sau đó DuckDB executor còn có `safeQuery`. Tuy nhiên regex không phải security boundary hoàn hảo; production nên dùng DB read-only thật, SQL parser/AST, giới hạn resource và isolate process.

**Hỏi:** Confidence có ý nghĩa gì?

**Trả lời:** Với intent, confidence được map từ cosine score; với NL2SQL là giá trị LLM trả. Code dùng ngưỡng 0.70 để hỏi lại. Cần calibrate bằng test set vì confidence LLM không tự động là xác suất đúng.

**Hỏi:** Làm sao chống hallucination column/table?

**Trả lời:** Prompt đưa schema từ `session_columns`, guard allow-list table, execute thật trên DuckDB nên query sai sẽ fail. Có thể cải thiện bằng validate column AST và retry có error feedback.

**Hỏi:** Conversation history dùng ở đâu?

**Trả lời:** `naturalLanguageToSQL` lấy 10 message gần nhất, đưa vào Groq messages để xử lý follow-up như “tháng đó”. Nhưng history được giới hạn theo số message, chưa có token budget/summary memory.

### DuckDB/performance

**Hỏi:** Vì sao có shared DuckDB singleton?

**Trả lời:** Để session service và chatbot service nhìn thấy cùng các bảng trong cùng process. Nếu mỗi service tự tạo DuckDB connection/file khác nhau, bảng session có thể không tồn tại ở nơi query.

**Hỏi:** Có thể scale ngang nhiều instance không?

**Trả lời:** Không an toàn nếu nhiều process cùng ghi một DuckDB file hoặc mỗi instance có memory khác nhau. Cần single-writer, external analytical DB, object-storage query engine hoặc route session về đúng worker.

**Hỏi:** `safeQuery` đã thực sự bọc read-only transaction chưa?

**Trả lời:** Chưa hoàn toàn. Code tạo biến `wrappedSQL = BEGIN TRANSACTION READ ONLY...` nhưng lại gọi `conn.all(sql)`, không gọi `conn.all(wrappedSQL)`. Hiện chỉ còn các check string/keyword; đây là điểm cần nói thẳng khi review.

### Data cleaning/statistics

**Hỏi:** Cleaning có mutate bảng gốc không?

**Trả lời:** Không; mỗi bước `CREATE TABLE ... AS SELECT` tạo bảng mới và session trỏ tới bảng cuối. Dễ rollback logic nhưng tốn storage, cần cleanup.

**Hỏi:** Statistics được cache vì sao?

**Trả lời:** Null/unique/min/max/mean là các phép aggregate tương đối tốn; cache vào `session_columns` giúp overview, prompt và report đọc nhanh.

**Hỏi:** Chất lượng dữ liệu score tính thế nào?

**Trả lời:** Code trừ điểm theo average null percentage và low unique columns. Nhưng implementation hiện có vấn đề: `calculateCompleteness` dùng `columns[0].nullCount` làm số row, và low-unique ratio cũng chia cho `nullCount`, không phải `session.totalRows`. Cần sửa trước khi dùng score trong quyết định quan trọng.

### Database/design

**Hỏi:** Vì sao report/chat data dùng JSONB?

**Trả lời:** Kết quả query và chart có schema thay đổi theo dataset/query, JSONB phù hợp cho payload linh hoạt. Đổi lại cần giới hạn kích thước, version schema và cân nhắc lưu object storage nếu result lớn.

**Hỏi:** Soft delete session có cleanup DuckDB không?

**Trả lời:** Chưa. `closeSession` update status, softDelete Postgres, nhưng có TODO cleanup DuckDB table. Nên có background cleanup theo `deleted_at` và whitelist table names.

**Hỏi:** Vì sao `synchronize: true` nguy hiểm?

**Trả lời:** TypeORM có thể tự thay đổi schema theo entity khi app start, khó kiểm soát production. Nên dùng migration versioned; hiện `data-source.ts` đang để `synchronize: true` dù comment nói dùng manual schema.

## 8. Các điểm lệch code cần nhớ khi học/review

Đây là phần dễ bị hỏi khi người phỏng vấn mở repo:

1. **Luồng chính là TypeScript.** `backend-java` có `ChatbotController` và `DuckDBService` riêng, nhưng đó là API direct SQL `/api/v1/chatbot/query`, không dùng intent/NL2SQL/report của TypeScript.
2. **Java chatbot chưa có LLM và chưa có SQL guard.** Nó nhận SQL trực tiếp rồi chạy JDBC `executeQuery`; nếu expose production cần auth/allow-list/read-only/resource limit.
3. **Docs rộng hơn route thật.** Docs nói có clean/query/insight endpoint nhưng `analysis.route.ts` hiện không mount các endpoint đó.
4. **Tests cũ tham chiếu file không tồn tại.** Một số test import `groq-chatbot.service`; repo hiện không có file đó. `src/module/analyzeChatbot/tests/README.md` cũng nhắc `api-test.ts`, `quick-test.ts` không thấy trong file list hiện tại.
5. **`interfaces/chatbot.interface.ts` là legacy/incomplete.** Nó import `SQLiteExecutor`, trong khi `database/index.ts` chỉ export `DuckDBExecutor`.
6. **`schema/gcs-catalog.ts` không nằm trên flow session hiện tại.** Flow thật lấy schema bằng DuckDB `DESCRIBE` rồi lưu `session_columns`.
7. **Authorization theo session còn thiếu.** Auth chỉ chứng minh request có user; nhiều controller/service chưa kiểm tra session thuộc user đó.
8. **Error message chưa đồng nhất.** Có nhánh trả tiếng Việt, nhánh error query trả `Sorry, I encountered an error...`.
9. **Chart/response có hai cơ chế.** `response-generator.service.ts` có local/LLM formatter nhưng current `ChatbotAnalysisService` tự dùng `generateResponseMessage`, nên response-generator có thể là code cũ/chưa được wiring.
10. **Report `executive` lưu thành `summary`.** Service có type executive nhưng entity chỉ cho summary/detailed/custom, nên map executive -> summary là chủ ý tương thích nhưng mất distinction ở DB.
11. **Config database đang lệch giữa các file.** `data-source.ts` mặc định Postgres database `doan`, password `123456`; `docker-compose.yml` tạo `appdb` với password `postgres123`; `.env.example` còn dùng tên biến kiểu `DB_USERNAME`/`DB_DATABASE`. Khi setup local phải chọn một bộ config và map đúng sang `DB_USER`/`DB_NAME` mà code đang đọc.

## 9. Cách học lại repo trong 1 buổi

Đọc theo thứ tự này, mỗi bước tự trả lời câu hỏi bên cạnh:

1. `src/app.ts` + `analysis.route.ts`: API nào thực sự chạy?
2. `analysis.controller.ts`: request/response shape là gì?
3. `analysis-session.service.ts`: session tạo và load dữ liệu ra sao?
4. `duckdb-shared.ts` + `duckdb-executor.ts`: dữ liệu nằm trong DB nào, query chạy ở đâu?
5. Entities + repositories: mỗi state được lưu ở bảng nào?
6. `chatbot-analysis.service.ts`: đọc từng nhánh của `sendMessage`.
7. `embedding-intent-classifier.service.ts` + `nl2sql.service.ts`: AI routing khác AI query thế nào?
8. `sql-guard.service.ts`: security boundary nằm ở đâu và còn lỗ hổng gì?
9. `strategic-reasoning.service.ts` + `chart-recommendation.service.ts`: câu hỏi phức tạp đi khác câu hỏi thường ra sao?
10. `report-generator.service.ts` + `report-ai.service.ts`: output cuối cùng được persist thế nào?
11. Cuối cùng đọc docs/tests để tìm phần intended nhưng chưa wiring.

## 10. Một câu trả lời mẫu khi phỏng vấn

> Em xây chatbot phân tích dữ liệu theo session. Dataset gốc nằm trên GCS, khi user tạo session backend tải CSV vào một shared persistent DuckDB table và lưu schema/statistics vào PostgreSQL. Khi user hỏi, hệ thống dùng embedding để phân loại intent; câu hỏi query được Groq chuyển thành DuckDB SQL có schema context, qua SQL guard rồi execute trên đúng table của session. Kết quả được sanitize, đề xuất chart, lưu vào chat history và trả về frontend. Các câu hỏi strategic được tách thành nhiều query rồi đưa qua reasoning layer để sinh insights/recommendations. PostgreSQL là metadata/state store, DuckDB là analytical store; hai phần hiện đồng bộ theo background status nên cần recovery/cleanup job nếu triển khai production.
