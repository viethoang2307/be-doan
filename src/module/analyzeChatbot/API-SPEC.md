# Analysis Chatbot API Specification

## Overview

Module AI Chatbot phân tích dữ liệu, cho phép người dùng:
- Tạo session phân tích từ dataset
- Chat với AI để query dữ liệu bằng ngôn ngữ tự nhiên (Tiếng Việt/English)
- Xem insights và tạo reports tự động

**Base URL:** `/api/analysis`

**Authentication:** Tất cả endpoints yêu cầu Bearer Token

---

## 1. Session Management

### 1.1 Create Session
Tạo session phân tích mới từ dataset.

```
POST /api/analysis/sessions
```

**Request Body:**
```json
{
  "datasetId": 123,
  "sessionName": "Sales Analysis Q4 2024",
  "autoClean": false,
  "cleaningOptions": {
    "removeDuplicates": true,
    "trimWhitespace": true,
    "handleMissingValues": "keep"
  }
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| datasetId | number | ✅ | ID của dataset cần phân tích |
| sessionName | string | ❌ | Tên session (auto-generate nếu không có) |
| autoClean | boolean | ❌ | Tự động clean data khi tạo session |
| cleaningOptions | object | ❌ | Tùy chọn cleaning |

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "sessionName": "Sales Analysis Q4 2024",
    "status": "loading",
    "duckdbTableName": "session_1_data",
    "createdAt": "2024-12-18T10:00:00Z"
  },
  "message": "Analysis session created successfully. Data is being loaded..."
}
```

---

### 1.2 Get User Sessions
Lấy danh sách sessions của user.

```
GET /api/analysis/sessions
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "sessionName": "Sales Analysis Q4 2024",
      "status": "ready",
      "rowCount": 10000,
      "columnCount": 15,
      "createdAt": "2024-12-18T10:00:00Z",
      "lastActivityAt": "2024-12-18T12:30:00Z"
    }
  ],
  "message": "Sessions retrieved successfully"
}
```

---

### 1.3 Get Session Details
Lấy chi tiết session.

```
GET /api/analysis/sessions/:id
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "sessionName": "Sales Analysis Q4 2024",
    "status": "ready",
    "duckdbTableName": "session_1_data",
    "duckdbCleanedTable": "session_1_cleaned",
    "rowCount": 10000,
    "columnCount": 15,
    "fileSize": "2.5 MB",
    "createdAt": "2024-12-18T10:00:00Z"
  },
  "message": "Session retrieved successfully"
}
```

**Session Status:**
| Status | Description |
|--------|-------------|
| loading | Đang load data vào DuckDB |
| ready | Sẵn sàng để query |
| analyzing | Đang xử lý query |
| error | Có lỗi xảy ra |
| closed | Session đã đóng |

---

### 1.4 Get Session Overview
Lấy overview với statistics.

```
GET /api/analysis/sessions/:id/overview
```

**Response:**
```json
{
  "success": true,
  "data": {
    "session": { ... },
    "columns": [ ... ],
    "overview": {
      "fileSize": "2.5 MB",
      "completeness": 95.5,
      "dataQualityScore": 87.3
    }
  },
  "message": "Session overview retrieved successfully"
}
```

---

### 1.5 Get Column Details
Lấy thông tin chi tiết các columns.

```
GET /api/analysis/sessions/:id/columns
GET /api/analysis/sessions/:id/columns?columnName=revenue
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "columnName": "revenue",
      "dataType": "DOUBLE",
      "nullCount": 5,
      "nullPercentage": 0.05,
      "uniqueCount": 9500,
      "minValue": 10.5,
      "maxValue": 99999.99,
      "meanValue": 1500.75,
      "sampleValues": [100.5, 250.0, 1500.0]
    }
  ],
  "message": "Column details retrieved successfully"
}
```

### 1.7 Close Session
Đóng và xóa session.

```
DELETE /api/analysis/sessions/:id
```

---

## 2. AI Chat

### 2.1 Send Message
Gửi tin nhắn cho AI chatbot.

```
POST /api/analysis/sessions/:id/chat
```

**Request Body:**
```json
{
  "message": "Show me top 10 customers by revenue"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "role": "assistant",
    "content": "I found 10 results. Here's what I found: I've created a bar chart to visualize the data.",
    "sqlQuery": "SELECT customer_name, SUM(revenue) as total_revenue FROM session_1_data GROUP BY customer_name ORDER BY total_revenue DESC LIMIT 10",
    "queryResultPreview": [
      { "customer_name": "Acme Corp", "total_revenue": 150000 },
      { "customer_name": "Tech Inc", "total_revenue": 120000 }
    ],
    "queryResultCount": 10,
    "executionTimeMs": 45,
    "chartType": "bar",
    "chartData": {
      "type": "bar",
      "title": "Top 10 Customers by Revenue",
      "description": "Bar chart showing top customers",
      "xAxis": "customer_name",
      "yAxis": "total_revenue",
      "config": {
        "showLegend": true,
        "sortBy": "value",
        "sortOrder": "desc"
      }
    }
  },
  "message": "Message processed successfully"
}
```

**Supported Chart Types:**
- `bar` - Bar chart
- `line` - Line chart
- `pie` - Pie chart
- `donut` - Donut chart
- `scatter` - Scatter plot
- `area` - Area chart
- `stacked_bar` - Stacked bar chart
- `histogram` - Histogram
- `heatmap` - Heatmap
- `table` - Data table

---

### 2.2 Get Chat History
Lấy lịch sử chat.

```
GET /api/analysis/sessions/:id/messages
GET /api/analysis/sessions/:id/messages?limit=20
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "role": "user",
      "content": "Show me revenue by month",
      "createdAt": "2024-12-18T10:05:00Z"
    },
    {
      "id": 2,
      "role": "assistant",
      "content": "Here's the revenue breakdown by month...",
      "sql": "SELECT ...",
      "data": [...],
      "chart": {...},
      "executionTime": 32,
      "createdAt": "2024-12-18T10:05:01Z"
    }
  ],
  "message": "Chat history retrieved successfully"
}
```

---

### 2.3 Get Query Suggestions
Lấy gợi ý câu hỏi với các mức độ khó khác nhau.

```
GET /api/analysis/sessions/:id/suggestions
GET /api/analysis/sessions/:id/suggestions?difficulty=easy
```

**Query Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| difficulty | string | ❌ | Filter theo mức độ: `easy`, `medium`, `hard`, `expert` |

**Response (All suggestions):**
```json
{
  "success": true,
  "data": {
    "all": [
      {
        "question": "Cho xem 10 dòng dữ liệu đầu tiên",
        "description": "Xem nhanh cấu trúc và mẫu dữ liệu",
        "difficulty": "easy",
        "difficultyLabel": "🟢 Dễ",
        "category": "basic",
        "categoryLabel": "Cơ bản",
        "expectedComplexity": "SELECT * LIMIT 10"
      },
      {
        "question": "Top 10 khách hàng có doanh thu cao nhất",
        "description": "Xếp hạng theo giá trị cao nhất",
        "difficulty": "medium",
        "difficultyLabel": "🟡 Trung bình",
        "category": "aggregation",
        "categoryLabel": "Tổng hợp",
        "expectedComplexity": "GROUP BY + ORDER BY DESC LIMIT 10"
      },
      {
        "question": "So sánh doanh thu giữa các vùng",
        "description": "Phân tích so sánh giữa các nhóm",
        "difficulty": "hard",
        "difficultyLabel": "🟠 Khó",
        "category": "comparison",
        "categoryLabel": "So sánh",
        "expectedComplexity": "Multiple GROUP BY + comparison"
      },
      {
        "question": "Phân tích xu hướng và đề xuất hành động cải thiện",
        "description": "Phân tích chiến lược với recommendations",
        "difficulty": "expert",
        "difficultyLabel": "🔴 Chuyên gia",
        "category": "strategic",
        "categoryLabel": "Chiến lược",
        "expectedComplexity": "Multi-query strategic analysis"
      }
    ],
    "byDifficulty": {
      "easy": {
        "label": "🟢 Dễ",
        "suggestions": [...]
      },
      "medium": {
        "label": "🟡 Trung bình",
        "suggestions": [...]
      },
      "hard": {
        "label": "🟠 Khó",
        "suggestions": [...]
      },
      "expert": {
        "label": "🔴 Chuyên gia",
        "suggestions": [...]
      }
    },
    "total": 12
  },
  "message": "Suggestions generated successfully"
}
```

**Response (Filtered by difficulty):**
```json
{
  "success": true,
  "data": {
    "difficulty": "easy",
    "difficultyLabel": "🟢 Dễ",
    "suggestions": [
      {
        "question": "Cho xem 10 dòng dữ liệu đầu tiên",
        "description": "Xem nhanh cấu trúc và mẫu dữ liệu",
        "difficulty": "easy",
        "difficultyLabel": "🟢 Dễ",
        "category": "basic",
        "categoryLabel": "Cơ bản",
        "expectedComplexity": "SELECT * LIMIT 10"
      },
      {
        "question": "Có bao nhiêu dòng dữ liệu?",
        "description": "Đếm tổng số bản ghi trong dataset",
        "difficulty": "easy",
        "difficultyLabel": "🟢 Dễ",
        "category": "basic",
        "categoryLabel": "Cơ bản",
        "expectedComplexity": "COUNT(*)"
      }
    ],
    "total": 3
  },
  "message": "Suggestions generated successfully"
}
```

**Difficulty Levels:**
| Level | Label | Description |
|-------|-------|-------------|
| `easy` | 🟢 Dễ | Câu hỏi đơn giản cho người mới bắt đầu |
| `medium` | 🟡 Trung bình | Phân tích cơ bản với GROUP BY, aggregation |
| `hard` | 🟠 Khó | So sánh, tính toán phức tạp, xu hướng |
| `expert` | 🔴 Chuyên gia | Phân tích chiến lược, business insights |

**Categories:**
| Category | Label | Description |
|----------|-------|-------------|
| `basic` | Cơ bản | SELECT, COUNT cơ bản |
| `aggregation` | Tổng hợp | SUM, AVG, GROUP BY |
| `comparison` | So sánh | So sánh giữa các nhóm |
| `trend` | Xu hướng | Phân tích theo thời gian |
| `advanced` | Nâng cao | Tính toán phức tạp |
| `strategic` | Chiến lược | Business insights, recommendations |

---

### 2.4 Suggestions Examples

**Get all suggestions:**
```bash
curl http://localhost:3000/api/analysis/sessions/66/suggestions \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Get easy questions only:**
```bash
curl "http://localhost:3000/api/analysis/sessions/66/suggestions?difficulty=easy" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Get expert-level questions:**
```bash
curl "http://localhost:3000/api/analysis/sessions/66/suggestions?difficulty=expert" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## 4. Reports

### 4.1 Generate Report
Tạo report với AI.

```
POST /api/analysis/sessions/:id/reports
```

**Request Body:**
```json
{
  "reportType": "detailed",
  "title": "Q4 2024 Sales Report",
  "sections": ["overview", "trends", "recommendations"]
}
```

| reportType | Description |
|------------|-------------|
| summary | Báo cáo tóm tắt ngắn gọn |
| detailed | Báo cáo chi tiết đầy đủ |
| custom | Báo cáo tùy chỉnh với sections cụ thể |

---

### 4.2 Get Reports
Lấy danh sách reports của session.

```
GET /api/analysis/sessions/:id/reports
```

---

### 4.3 Get Report by ID
Lấy chi tiết report.

```
GET /api/analysis/reports/:reportId
```

---

### 4.4 Export Report
Export report ra file.

```
GET /api/analysis/reports/:reportId/export/json
```

**Supported Formats:**
- `json` - JSON format

---

## Error Responses

Tất cả errors trả về format:

```json
{
  "success": false,
  "message": "Error description",
  "error": "Detailed error message"
}
```

**Common Error Codes:**
| Status | Description |
|--------|-------------|
| 400 | Bad Request - Invalid parameters |
| 401 | Unauthorized - Missing/invalid token |
| 404 | Not Found - Session/Report not found |
| 500 | Internal Server Error |

---

## Example Queries (Vietnamese)

AI chatbot hỗ trợ cả tiếng Việt và tiếng Anh:

```
"Tổng doanh thu tháng này"
"Top 10 khách hàng mua nhiều nhất"
"Doanh thu theo tháng"
"So sánh doanh thu Q3 và Q4"
"Sản phẩm bán chạy nhất"
"Xu hướng doanh thu 6 tháng gần đây"
```

---

## Architecture

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│   Frontend      │────▶│  Analysis API    │────▶│   DuckDB        │
│   (React)       │     │  (Express)       │     │   (In-memory)   │
└─────────────────┘     └──────────────────┘     └─────────────────┘
                               │
                               ▼
                        ┌──────────────────┐
                        │   Groq AI        │
                        │   (NL2SQL)       │
                        └──────────────────┘
```

**Tech Stack:**
- DuckDB: In-memory OLAP database
- Groq AI: Natural language to SQL conversion
- TypeScript + Express: API server
- TypeORM: PostgreSQL for session/message storage
