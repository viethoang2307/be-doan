# Chatbot Java Spring Boot - kiến trúc học lại

Đây là bản chuyển phần chatbot lõi từ TypeScript/Express sang Java Spring Boot. Phạm vi hiện tại là:

`message -> intent -> NL2SQL -> SQL guard -> DuckDB -> chart -> response -> PostgreSQL history`

Phần này đã có session theo user, lịch sử chat, Groq NL2SQL, query DuckDB, read-only SQL guard, chart recommendation và endpoint direct SQL tương thích. GCS/CSV loader, strategic multi-query, insight và report là phase tiếp theo; chúng sẽ cắm vào các port hiện tại thay vì làm lại application service.

## 1. Luồng request

```mermaid
sequenceDiagram
    participant FE as Frontend
    participant C as ChatbotController
    participant A as ChatbotApplicationService
    participant I as IntentClassifier
    participant L as LanguageModelPort
    participant G as SqlGuard
    participant D as AnalyticalQueryPort
    participant V as ChartRecommendationPort
    participant P as PostgreSQL

    FE->>C: POST /sessions/{id}/messages
    C->>A: ask(sessionId, request, currentUser)
    A->>P: verify session belongs to user
    A->>P: save user message
    A->>I: classify(question)
    alt greeting/help/metadata/off-topic
        A->>A: ConversationResponseStrategy
    else query/strategic
        A->>L: generateSql(question, schema, history)
        L-->>A: SqlGeneration
        A->>G: validateAndNormalize(sql, allowedTables)
        G-->>A: safe SELECT/WITH
        A->>D: execute(safeSql, maxRows)
        D-->>A: QueryResult
        A->>V: recommend(question, result)
        V-->>A: ChartRecommendation
        A->>A: QueryResponseStrategy
    end
    A->>P: save assistant message
    A-->>C: ChatbotResponse
    C-->>FE: ApiResponse
```

## 2. Map từ TypeScript sang Java

| Trách nhiệm cũ | Java mới | Ý nghĩa |
|---|---|---|
| `analysis.controller.ts` | `controller/ChatbotController` | Chỉ nhận HTTP, validate DTO và trả response |
| `chatbot-analysis.service.ts` | `application/ChatbotApplicationService` | Orchestrate use case, không chứa chi tiết HTTP/Groq/JDBC |
| `analysis-session.service.ts` | `application/ChatbotApplicationService` + `AnalysisSessionRepository` | Tạo session, kiểm tra ownership, trạng thái |
| `embedding-intent-classifier.service.ts` | `domain/service/IntentClassifier` + `RuleBasedIntentClassifier` | Port tách khỏi implementation; có thể thay rule bằng embedding |
| `nl2sql.service.ts` | `domain/port/out/LanguageModelPort` + `adapter/out/groq/GroqLanguageModelAdapter` | Groq là adapter, domain không phụ thuộc vendor |
| `sql-guard.service.ts` | `SqlGuard` + `ReadOnlySqlGuard` | Chỉ cho SELECT/WITH, chặn multi-statement và table ngoài session |
| `duckdb-executor.ts` | `AnalyticalQueryPort` + `service/DuckDBService` | JDBC adapter trả về model trung lập `QueryResult` |
| `chart-recommendation.service.ts` | `ChartRecommendationPort` + `RuleBasedChartRecommendationAdapter` | Chính sách chart độc lập với application flow |
| `response-generator.service.ts` | `ResponseStrategy` + `QueryResponseStrategy` | Strategy cho câu hỏi có dữ liệu |
| conversational response | `ConversationResponseStrategy` | Strategy cho greeting/help/metadata/off-topic |
| `chat_sessions` | `AnalysisSessionEntity` | Một phiên phân tích thuộc một user |
| `chat_messages` | `ChatMessageEntity` | User/assistant message, SQL, data, chart, timing |

## 3. SOLID được dùng ở đâu?

### S - Single Responsibility

- `ChatbotController`: HTTP boundary.
- `ChatbotApplicationService`: điều phối use case.
- `ReadOnlySqlGuard`: policy bảo vệ SQL.
- `DuckDBService`: JDBC và mapping result.
- `GroqLanguageModelAdapter`: gọi Groq và parse JSON.
- `RuleBasedChartRecommendationAdapter`: quyết định chart.

Nếu một class vừa gọi Groq, vừa query DB, vừa format HTTP thì thay đổi một yêu cầu sẽ kéo theo nhiều lý do sửa. Tách như trên giúp từng file có một lý do thay đổi rõ ràng.

### O - Open/Closed

Application service chỉ biết `LanguageModelPort`, `IntentClassifier`, `ChartRecommendationPort`. Vì vậy có thể thêm:

- `EmbeddingIntentClassifier` thay `RuleBasedIntentClassifier`.
- `OpenAiLanguageModelAdapter` hoặc mock adapter thay Groq.
- `LlmChartRecommendationAdapter` thay rule-based chart.

Không cần sửa controller và phần orchestration.

### L - Liskov Substitution

Các implementation phải giữ contract của port: `AnalyticalQueryPort.execute` luôn trả `QueryResult`, không để controller biết JDBC. Khi viết fake adapter cho test, application service vẫn chạy được qua cùng contract.

### I - Interface Segregation

Không tạo một `ChatbotService` khổng lồ. Port được tách theo nhu cầu: query, language model, chart recommendation. Consumer chỉ phụ thuộc interface mà nó thực sự dùng.

### D - Dependency Inversion

`ChatbotApplicationService` phụ thuộc abstraction ở `domain/port/out`, không phụ thuộc `RestClient`, Groq hay `Connection`. Spring inject adapter ở runtime.

## 4. Design pattern

| Pattern | Vị trí | Tác dụng |
|---|---|---|
| Hexagonal / Ports & Adapters | `domain/port/out` và `adapter/out` | Tách business flow khỏi Groq, DuckDB, PostgreSQL |
| Application Service / Facade | `ChatbotApplicationService` | Một entry point cho use case, transaction flow dễ đọc |
| Strategy | `ResponseStrategy`, query/conversation strategies | Mỗi intent có cách trả lời riêng |
| Factory | `ResponseStrategyFactory` | Chọn strategy phù hợp từ danh sách Spring bean |
| Adapter | `GroqLanguageModelAdapter`, `DuckDBService` | Đổi API/vendor thành interface nội bộ |
| Repository | `AnalysisSessionRepository`, `ChatMessageRepository` | Đóng gói truy cập PostgreSQL qua JPA |
| DTO/Mapper | `ChatbotDtos`, mapping methods trong application service | Không expose JPA entity ra API |
| Policy Object | `ReadOnlySqlGuard` | Gom rule an toàn SQL thành một object test độc lập |

## 5. Database và ownership

### PostgreSQL

Java tạo/đồng bộ hai bảng chính bằng JPA `ddl-auto: update` trong môi trường học:

```text
users
  id PK

analysis_sessions
  id PK
  user_id FK -> users.id
  dataset_id
  session_name
  status
  duckdb_table_name
  created_at, updated_at

chat_messages
  id PK
  session_id FK -> analysis_sessions.id
  role
  content
  answer
  sql_query
  data_json
  chart_json
  execution_time_ms
  created_at, updated_at
```

Ownership được enforce ở repository bằng `findByIdAndUser_Id` và `existsByUser_IdAndDuckdbTableName`; đây là lớp bắt buộc để user không đọc session/table của người khác.

Trong production nên đổi sang Flyway/Liquibase, dùng `ddl-auto: validate`, thêm index cho:

```sql
create index idx_analysis_sessions_user_created
    on analysis_sessions(user_id, created_at desc);
create index idx_chat_messages_session_created
    on chat_messages(session_id, created_at);
```

### DuckDB

DuckDB là analytical store, cấu hình bằng `DUCKDB_PATH`. `DuckDBService` mở một JDBC connection, `DESCRIBE` schema, execute query và map row thành `Map<String,Object>`.

Ở phase hiện tại `createSession` giả định table đã tồn tại trong DuckDB. Phase tiếp theo sẽ thêm `DatasetLoaderPort`:

```text
datasetId -> metadata/storage object -> GCS CSV -> DuckDB table -> AnalysisSession
```

Điểm này quan trọng khi trả lời phỏng vấn: PostgreSQL giữ metadata/lịch sử; DuckDB giữ dữ liệu phân tích; không dùng PostgreSQL để chạy analytics nặng.

## 6. Security cần nhớ

- JWT subject phải là email vì `UserDetailsService` load user bằng email; user id được đặt thêm trong claim.
- `/api/v1/chatbot/**` yêu cầu authenticated.
- Không tin SQL do LLM trả về: guard chạy trước DuckDB.
- Chỉ cho `SELECT`/`WITH`, chặn `INSERT`, `UPDATE`, `DELETE`, `DROP`, `ALTER`, `COPY`, `ATTACH`, semicolon và table ngoài allow-list.
- `maxRows` lấy từ `CHATBOT_MAX_ROWS`, tránh trả dữ liệu vô hạn.
- SQL guard là defense-in-depth; quyền DB, timeout, resource limit và audit log vẫn cần ở production.

## 7. Câu hỏi phỏng vấn để tự kiểm tra

1. Vì sao controller không gọi trực tiếp Groq/JDBC?
2. Nếu đổi Groq sang OpenAI, cần sửa những file nào?
3. Vì sao `LanguageModelPort` là interface nhưng `GroqLanguageModelAdapter` là component?
4. SQL guard chống được các rủi ro nào, và không chống được rủi ro nào?
5. Vì sao phải check `session.user_id` ở query repository thay vì chỉ nhận `sessionId`?
6. Tại sao lịch sử hội thoại phải lấy trước khi lưu user message hiện tại?
7. `QueryResponseStrategy` và `ConversationResponseStrategy` đang giải quyết vấn đề gì?
8. Nếu thêm intent `REPORT`, nên mở rộng ở đâu để không phá code cũ?
9. Vì sao DuckDB và PostgreSQL tách riêng?
10. Khi nào `ddl-auto: update` không còn phù hợp?
11. Nếu hai request cùng dùng một DuckDB connection thì nguy cơ gì? `synchronized` hiện tại giải quyết trade-off nào?
12. Làm thế nào test `ChatbotApplicationService` mà không gọi Groq và không cần DuckDB thật?

## 8. Cách học theo thứ tự

1. Đọc `ChatbotController` để thấy HTTP contract.
2. Đọc `ChatbotApplicationService.ask` và tự vẽ lại sequence.
3. Đọc ba port rồi mới đọc các adapter.
4. Đọc `ReadOnlySqlGuard`, viết test cho câu SQL hợp lệ/không hợp lệ.
5. Đọc hai entity và repository, đối chiếu với ownership.
6. Sau cùng thay từng adapter bằng fake để hiểu Dependency Inversion.

Build note: module này hiện chưa có Maven Wrapper và máy môi trường chưa expose `mvn` trong PATH; vì vậy cần chạy `mvn -DskipTests package` trên máy có Maven để compile đầy đủ dependency Spring/JPA/DuckDB.
