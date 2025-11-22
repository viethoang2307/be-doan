# AI Services - Giải thích chi tiết

## Tổng quan folder `ai/`

Folder này chứa 3 files chính xử lý AI-powered chatbot:

```
ai/
├── chatbot-ai.service.ts    ← Main service (quản lý sessions, xử lý queries)
├── nl2sql.service.ts         ← NL2SQL engine (gọi Groq API, generate SQL)
└── embedding.ts              ← Text embeddings (OpenAI, cho semantic search)
```

---

## 1. chatbot-ai.service.ts

### 📋 Mục đích
Service chính để quản lý chatbot sessions và xử lý user queries.

### 🏗️ Class: `ChatbotAIService`

#### Private Properties

```typescript
private static sessions = new Map<string, ChatbotAISession>()
```
- **Mục đích**: Lưu trữ tất cả sessions (nhiều datasets)
- **Key**: datasetId (vd: "default", "sales-2024")
- **Value**: ChatbotAISession object

```typescript
private static isInitialized = false
```
- **Mục đích**: Flag để check service đã init chưa
- **Tránh**: Initialize nhiều lần

---

### 📦 Interface: `ChatbotAISession`

```typescript
interface ChatbotAISession {
  datasetId: string                    // ID của dataset
  schema: DatabaseSchema               // Schema của database
  executor: DuckDBExecutor | SQLiteExecutor  // Executor để chạy SQL
  conversationHistory: Array<{         // Lịch sử hội thoại
    role: "user" | "assistant"
    content: string
  }>
  ready: boolean                       // Session sẵn sàng chưa
}
```

---

### 🔧 Methods

#### 1. `initializeWithDuckDB(db, datasetId)`

**Mục đích**: Khởi tạo chatbot với DuckDB database

**Input**:
- `db: Database` - DuckDB instance
- `datasetId: string` - ID để identify dataset

**Output**: `Promise<ChatbotAISession>`

**Flow**:
```
1. Log "Initializing AI-Powered Chatbot..."
2. Call initializeNL2SQL() 
   → Khởi tạo Groq client
3. Create DuckDBExecutor
4. Read database schema
   → Lấy tables, columns, row counts
5. Create session object
6. Store in sessions Map
7. Set isInitialized = true
8. Return session
```

**Khi nào dùng**: Production với DuckDB + Parquet files

**Example**:
```typescript
const session = await ChatbotAIService.initializeWithDuckDB(
  duckdbInstance, 
  "sales-2024"
)
```

---

#### 2. `initializeDefaultSession()`

**Mục đích**: Khởi tạo với mock database (testing)

**Input**: None

**Output**: `Promise<void>`

**Flow**:
```
1. Check if already initialized → return
2. Log "Initializing NL2SQL Service..."
3. Call initializeNL2SQL()
   → Khởi tạo Groq client
4. Create SQLiteExecutor (in-memory)
5. Call initializeMockDatabase()
   → Tạo tables: customers, orders, products, order_items
   → Insert sample data
6. Read database schema
7. Create session with datasetId="default"
8. Store in sessions Map
9. Set isInitialized = true
```

**Khi nào dùng**: Testing, development, demos

**Example**:
```typescript
await ChatbotAIService.initializeDefaultSession()
```

---

#### 3. `processQuery(request)`

**Mục đích**: Xử lý câu hỏi của user (CORE METHOD)

**Input**:
```typescript
{
  query: string,        // Câu hỏi: "tổng doanh thu"
  datasetId?: string,   // Default: "default"
  userId?: string       // Optional: track user
}
```

**Output**: `Promise<QueryResponse>`

**Flow chi tiết**:

```
┌─────────────────────────────────────┐
│ 1. Get Session                      │
│    sessions.get(datasetId)          │
│    → Lấy schema, executor, history  │
└────────────┬────────────────────────┘
             │
             ▼
┌─────────────────────────────────────┐
│ 2. Generate SQL with Groq           │
│    generateSQLWithRetry({           │
│      query,                         │
│      schema,                        │
│      conversationHistory (last 6)   │
│    })                               │
│    → Call Groq API                  │
│    → Parse JSON response            │
└────────────┬────────────────────────┘
             │
             ▼
┌─────────────────────────────────────┐
│ 3. Handle Response Status           │
│                                     │
│    If "clarification":              │
│      → Return clarification message │
│                                     │
│    If "error":                      │
│      → Return error                 │
│                                     │
│    If "success":                    │
│      → Continue to execute SQL      │
└────────────┬────────────────────────┘
             │
             ▼
┌─────────────────────────────────────┐
│ 4. Execute SQL                      │
│    executor.executeQuery(sql)       │
│    → Run query on database          │
│    → Get results                    │
└────────────┬────────────────────────┘
             │
             ▼
┌─────────────────────────────────────┐
│ 5. Update Conversation History      │
│    conversationHistory.push(        │
│      { role: "user", content: ... },│
│      { role: "assistant", ... }     │
│    )                                │
│    → Keep last 20 messages          │
└────────────┬────────────────────────┘
             │
             ▼
┌─────────────────────────────────────┐
│ 6. Return Response                  │
│    {                                │
│      status: "success",             │
│      query,                         │
│      sql,                           │
│      explanation,                   │
│      confidence,                    │
│      results: { rows, ... }         │
│    }                                │
└─────────────────────────────────────┘
```

**Example**:
```typescript
const response = await ChatbotAIService.processQuery({
  query: "tổng doanh thu tháng này",
  datasetId: "default"
})

// Response:
{
  status: "success",
  query: "tổng doanh thu tháng này",
  sql: "SELECT SUM(total_amount) FROM orders WHERE ...",
  explanation: "Calculates total revenue for current month",
  confidence: 0.95,
  results: {
    rows: [{ total_revenue: 15000 }],
    rowCount: 1,
    columns: ["total_revenue"],
    executionTime: 12
  }
}
```

---

#### 4. `getSchema(datasetId)`

**Mục đích**: Lấy thông tin schema của database

**Input**: `datasetId: string` (default: "default")

**Output**: Schema object

**Flow**:
```
1. Get session from Map
2. Map schema.tables to simplified format
3. Calculate summary stats
4. Return formatted schema
```

**Example**:
```typescript
const schema = ChatbotAIService.getSchema("default")

// Returns:
{
  tables: [
    {
      name: "customers",
      rowCount: 100,
      columns: [
        { name: "id", type: "INTEGER", nullable: false },
        { name: "name", type: "TEXT", nullable: true }
      ]
    }
  ],
  summary: {
    totalTables: 4,
    totalColumns: 20,
    totalRows: 500,
    loadedAt: "2024-11-13T10:00:00Z"
  }
}
```

---

#### 5. `clearHistory(datasetId)`

**Mục đích**: Xóa conversation history

**Input**: `datasetId: string` (default: "default")

**Output**: `void`

**Khi nào dùng**:
- User bắt đầu topic mới
- Context không còn liên quan
- Reset conversation

**Example**:
```typescript
ChatbotAIService.clearHistory("default")
```

---

#### 6. `getMetrics()`

**Mục đích**: Lấy metrics của service

**Input**: None

**Output**: Metrics object

**Example**:
```typescript
const metrics = ChatbotAIService.getMetrics()

// Returns:
{
  initialized: true,
  activeSessions: 2,
  uptime: 3600,  // seconds
  memoryUsage: {
    rss: 50000000,
    heapTotal: 20000000,
    heapUsed: 15000000,
    external: 1000000
  }
}
```

---

#### 7. `isServiceInitialized()`

**Mục đích**: Check service đã init chưa

**Input**: None

**Output**: `boolean`

**Example**:
```typescript
if (ChatbotAIService.isServiceInitialized()) {
  // Service ready
}
```

---

## 2. nl2sql.service.ts

### 📋 Mục đích
Core NL2SQL engine - chuyển natural language thành SQL bằng Groq LLM.

### 🔧 Functions

#### 1. `initializeNL2SQL()`

**Mục đích**: Khởi tạo Groq client

**Input**: None

**Output**: `Promise<void>`

**Flow**:
```
1. Read GROQ_API_KEY from process.env
2. Throw error if not found
3. Create new Groq({ apiKey })
4. Store in groqClient variable
5. Log "NL2SQL engine initialized"
```

**Example**:
```typescript
await initializeNL2SQL()
```

---

#### 2. `buildSchemaPrompt(schema)`

**Mục đích**: Build phần schema cho system prompt

**Input**: `DatabaseSchema`

**Output**: `string` (formatted schema)

**Flow**:
```
For each table:
  1. Add table name
  2. Add row count
  3. For each column:
     - Add column name
     - Add data type
     - Add nullable/not null
     - Add primary key if applicable
```

**Output example**:
```
# Database Schema

## Table: customers
Rows: 100
Columns:
  - customer_id: INTEGER NOT NULL (PRIMARY KEY)
  - name: TEXT NULL
  - email: TEXT NULL
  - country: TEXT NULL
  - created_at: DATE NULL

## Table: orders
Rows: 250
Columns:
  - order_id: INTEGER NOT NULL (PRIMARY KEY)
  - customer_id: INTEGER NULL
  - total_amount: DOUBLE NULL
  - order_date: DATE NULL
  - status: TEXT NULL
```

---

#### 3. `buildSystemPrompt(schema)`

**Mục đích**: Build complete system prompt cho Groq

**Input**: `DatabaseSchema`

**Output**: `string` (full prompt)

**Cấu trúc prompt**:
```
1. Role definition
   "You are an expert SQL query generator for DuckDB"

2. Database schema (from buildSchemaPrompt)

3. Instructions
   - Analyze question
   - Identify tables/columns needed
   - Generate valid SQL
   - Provide explanation
   - Ask clarification if ambiguous

4. Response format (JSON)
   {
     "status": "success" | "clarification",
     "sql": "SELECT ...",
     "explanation": "...",
     "confidence": 0.95
   }

5. Rules
   - Use DuckDB syntax
   - Proper table/column names
   - Add WHERE, JOIN, ORDER BY as needed
   - Handle Vietnamese & English
   - Ask clarification if confidence < 0.7

6. Examples (few-shot learning)
   - "tổng doanh thu" → SQL example
   - "top 10 khách hàng" → SQL example
   - "doanh thu" (ambiguous) → Clarification example
```

**Tại sao quan trọng**:
- Prompt engineering quyết định chất lượng SQL
- Few-shot examples giúp LLM hiểu pattern
- Rules giúp consistent output

---

#### 4. `generateSQL(request)`

**Mục đích**: Generate SQL từ natural language (CORE FUNCTION)

**Input**:
```typescript
{
  query: string,                    // User question
  schema: DatabaseSchema,           // Database schema
  conversationHistory?: Array<...>  // Previous messages
}
```

**Output**: `Promise<NL2SQLResponse>`

**Flow chi tiết**:

```
┌─────────────────────────────────────┐
│ 1. Check Cache                      │
│    Key: "query:timestamp"           │
│    → Cache hit? Return cached       │
│    → Cache miss? Continue           │
└────────────┬────────────────────────┘
             │
             ▼
┌─────────────────────────────────────┐
│ 2. Build System Prompt              │
│    buildSystemPrompt(schema)        │
│    → Include schema                 │
│    → Include instructions           │
│    → Include examples               │
└────────────┬────────────────────────┘
             │
             ▼
┌─────────────────────────────────────┐
│ 3. Build Messages Array             │
│    [                                │
│      { role: "system", content },   │
│      ...conversationHistory,        │
│      { role: "user", content }      │
│    ]                                │
└────────────┬────────────────────────┘
             │
             ▼
┌─────────────────────────────────────┐
│ 4. Call Groq API                    │
│    groq.chat.completions.create({   │
│      model: "llama-3.3-70b",        │
│      messages,                      │
│      temperature: 0.1,              │
│      max_tokens: 1000,              │
│      response_format: "json_object" │
│    })                               │
│    ⏱️  ~500-1000ms                  │
└────────────┬────────────────────────┘
             │
             ▼
┌─────────────────────────────────────┐
│ 5. Parse Response                   │
│    JSON.parse(response.content)     │
│    → Extract status, sql, etc       │
└────────────┬────────────────────────┘
             │
             ▼
┌─────────────────────────────────────┐
│ 6. Validate Response                │
│    - Has status field?              │
│    - If success, has sql?           │
│    - SQL is valid string?           │
└────────────┬────────────────────────┘
             │
             ▼
┌─────────────────────────────────────┐
│ 7. Cache Result                     │
│    sqlCache.set(key, result)        │
│    TTL: 30 minutes                  │
└────────────┬────────────────────────┘
             │
             ▼
┌─────────────────────────────────────┐
│ 8. Return Result                    │
│    {                                │
│      status: "success",             │
│      sql: "SELECT ...",             │
│      explanation: "...",            │
│      confidence: 0.95               │
│    }                                │
└─────────────────────────────────────┘
```

**Example**:
```typescript
const result = await generateSQL({
  query: "tổng doanh thu",
  schema: databaseSchema,
  conversationHistory: []
})

// Returns:
{
  status: "success",
  sql: "SELECT SUM(total_amount) as total_revenue FROM orders",
  explanation: "Calculates total revenue by summing all order amounts",
  confidence: 0.95
}
```

---

#### 5. `generateSQLWithRetry(request, maxRetries)`

**Mục đích**: Generate SQL với retry logic

**Input**:
- `request: NL2SQLRequest`
- `maxRetries: number` (default: 2)

**Output**: `Promise<NL2SQLResponse>`

**Flow**:
```
For attempt 1 to maxRetries:
  1. Call generateSQL(request)
  2. If status !== "error":
     → Return result (success or clarification)
  3. If status === "error":
     → Log "Attempt X failed, retrying..."
     → Wait (1s * attempt)
     → Continue to next attempt
  
If all attempts fail:
  → Return error with last error message
```

**Retry delays**:
- Attempt 1: No delay
- Attempt 2: Wait 1 second
- Attempt 3: Wait 2 seconds

**Khi nào retry**:
- Network timeout
- Rate limit (429)
- Temporary Groq API error

**Khi nào KHÔNG retry**:
- Invalid API key (401)
- Model not found (404)
- Success or clarification response

**Example**:
```typescript
const result = await generateSQLWithRetry({
  query: "tổng doanh thu",
  schema: databaseSchema
}, 3)  // Max 3 attempts
```

---

## 3. embedding.ts

### 📋 Mục đích
Generate text embeddings using OpenAI API (cho semantic search).

**Note**: File này hiện tại KHÔNG được dùng trong AI chatbot flow chính. Nó được giữ lại cho future features như:
- Semantic search trong documents
- Similar query suggestions
- Query clustering

### 🔧 Functions

#### 1. `initializeEmbeddingModel()`

**Mục đích**: Khởi tạo OpenAI client

**Input**: None

**Output**: `Promise<void>`

**Flow**:
```
1. Read OPENAI_API_KEY from process.env
2. Throw error if not found
3. Create new OpenAI({ apiKey })
4. Store in openaiClient variable
5. Log "OpenAI client initialized"
```

---

#### 2. `encodeText(text, type)`

**Mục đích**: Convert text thành vector embedding

**Input**:
- `text: string` - Text to encode
- `type: "query" | "document"` - Type of text

**Output**: `Promise<number[]>` - Vector embedding

**Flow**:
```
1. Create cache key: "type:text"
2. Check cache
   → Hit? Return cached embedding
3. Call OpenAI API:
   openai.embeddings.create({
     model: "text-embedding-3-small",
     input: text
   })
4. Extract embedding from response
5. Cache embedding (1 hour)
6. Return embedding
```

**Example**:
```typescript
const embedding = await encodeText("tổng doanh thu", "query")
// Returns: [0.123, -0.456, 0.789, ...] (1536 dimensions)
```

---

#### 3. `cosineSimilarity(a, b)`

**Mục đích**: Tính độ tương đồng giữa 2 vectors

**Input**:
- `a: number[]` - Vector 1
- `b: number[]` - Vector 2

**Output**: `number` (0-1, càng cao càng giống)

**Formula**:
```
similarity = (a · b) / (||a|| * ||b||)

Where:
  a · b = dot product
  ||a|| = magnitude of a
  ||b|| = magnitude of b
```

**Example**:
```typescript
const sim = cosineSimilarity(
  [1, 0, 0],
  [1, 0, 0]
)
// Returns: 1.0 (identical)

const sim2 = cosineSimilarity(
  [1, 0, 0],
  [0, 1, 0]
)
// Returns: 0.0 (orthogonal)
```

---

#### 4. `findTopMatches(queryText, documents, topK)`

**Mục đích**: Tìm documents giống query nhất

**Input**:
- `queryText: string` - Query text
- `documents: Array<{id, text}>` - List of documents
- `topK: number` (default: 5) - Number of results

**Output**: `Promise<Array<{id, similarity}>>`

**Flow**:
```
1. Encode query text
2. For each document:
   - Encode document text
   - Calculate cosine similarity
3. Sort by similarity (descending)
4. Take top K results
5. Return [{id, similarity}, ...]
```

**Example**:
```typescript
const matches = await findTopMatches(
  "tổng doanh thu",
  [
    { id: "q1", text: "total revenue" },
    { id: "q2", text: "customer count" },
    { id: "q3", text: "sum of sales" }
  ],
  2
)

// Returns:
[
  { id: "q1", similarity: 0.92 },
  { id: "q3", similarity: 0.87 }
]
```

---

## 📊 Data Flow Summary

```
User Question
     ↓
ChatbotAIService.processQuery()
     ↓
generateSQLWithRetry()
     ↓
generateSQL()
     ├─ Check cache
     ├─ Build prompt (with schema)
     ├─ Call Groq API
     ├─ Parse JSON
     ├─ Validate
     └─ Cache result
     ↓
SQL Query
     ↓
executor.executeQuery()
     ↓
Results
     ↓
Update conversation history
     ↓
Return to user
```

---

## 🎯 Key Takeaways

### chatbot-ai.service.ts
- **Vai trò**: Orchestrator - điều phối toàn bộ flow
- **Quản lý**: Sessions, conversation history
- **Xử lý**: User queries từ đầu đến cuối

### nl2sql.service.ts
- **Vai trò**: NL2SQL engine - core AI logic
- **Nhiệm vụ**: Chuyển natural language → SQL
- **Công nghệ**: Groq API (Llama 3.3 70B)

### embedding.ts
- **Vai trò**: Text embeddings (future use)
- **Nhiệm vụ**: Convert text → vectors
- **Công nghệ**: OpenAI embeddings API
- **Status**: Không dùng trong main flow hiện tại

---

## 💡 Best Practices

1. **Always initialize first**
   ```typescript
   await ChatbotAIService.initializeDefaultSession()
   ```

2. **Reuse sessions**
   ```typescript
   // Good
   const response1 = await ChatbotAIService.processQuery({...})
   const response2 = await ChatbotAIService.processQuery({...})
   
   // Bad - don't re-initialize
   await ChatbotAIService.initializeDefaultSession()
   await ChatbotAIService.initializeDefaultSession()
   ```

3. **Clear history when context changes**
   ```typescript
   ChatbotAIService.clearHistory("default")
   ```

4. **Handle all response statuses**
   ```typescript
   const response = await ChatbotAIService.processQuery({...})
   
   if (response.status === "success") {
     // Show results
   } else if (response.status === "clarification") {
     // Ask user for more info
   } else {
     // Show error
   }
   ```

5. **Monitor metrics**
   ```typescript
   const metrics = ChatbotAIService.getMetrics()
   console.log(`Active sessions: ${metrics.activeSessions}`)
   ```
