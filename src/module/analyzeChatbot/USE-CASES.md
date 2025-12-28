# Use Cases - Analysis Chatbot Module

## 1. Use-case: Hỏi đáp với Chatbot

### Thông tin chung

| Thuộc tính | Mô tả |
|------------|-------|
| **Tên use-case** | Hỏi đáp với Chatbot |
| **Mô tả** | Cho phép User đặt câu hỏi bằng ngôn ngữ tự nhiên (Tiếng Việt/English) về dataset trong session. Hệ thống sử dụng Groq AI (Llama 3.3 70B) để chuyển câu hỏi thành SQL, thực thi trên DuckDB và trả về kết quả kèm biểu đồ gợi ý. Hỗ trợ cả câu hỏi đơn giản và câu hỏi chiến lược phức tạp (strategic questions). |
| **Tác nhân** | Người dùng (User) |
| **Tiền điều kiện** | 1. Người dùng đã đăng nhập thành công (có Bearer Token hợp lệ)<br>2. Đã tạo session phân tích thành công (session status = "ready") |
| **Hậu điều kiện** | 1. Câu hỏi (role="user") và câu trả lời (role="assistant") được lưu vào bảng `chat_messages`<br>2. User nhận được kết quả dạng: text response + data table + chart recommendation (nếu phù hợp)<br>3. Session `lastActivityAt` được cập nhật |

### Luồng sự kiện chính

```
POST /api/analysis/sessions/:id/chat
Body: { "message": "Top 10 khách hàng có doanh thu cao nhất" }
```

| Bước | Mô tả | Component |
|------|-------|-----------|
| 1 | User mở màn hình chi tiết session (chat UI) | Frontend |
| 2 | User nhập câu hỏi tự nhiên vào ô nhập | Frontend |
| 3 | Hệ thống validate session (kiểm tra tồn tại, status = "ready" hoặc "analyzing") | `ChatbotAnalysisService.sendMessage()` |
| 4 | Hệ thống lưu message với role="user" vào `chat_messages` | `chatMessageRepository.save()` |
| 5 | Hệ thống cập nhật session status = "analyzing" | `analysisSessionRepository.update()` |
| 6 | Hệ thống kiểm tra loại câu hỏi: **Simple** hoặc **Strategic** | `isStrategicQuestion()` |
| 7a | **Nếu Simple Question:** Gọi NL2SQL service với schema + conversation history | `generateSQLWithRetry()` |
| 7b | **Nếu Strategic Question:** Decompose thành nhiều sub-queries | `decomposeQuestion()` |
| 8 | Groq AI (Llama 3.3 70B) sinh SQL query và trả về với confidence score | `nl2sql.service.ts` |
| 9 | Hệ thống kiểm tra confidence: nếu < 0.7 → yêu cầu clarification | `naturalLanguageToSQL()` |
| 10 | Hệ thống thực thi SQL trên DuckDB | `DuckDBExecutor.all()` |
| 11 | Hệ thống phân tích result set để đề xuất loại biểu đồ phù hợp bằng AI | `recommendChart()` |
| 12 | Hệ thống format kết quả với display names thân thiện | `generateResponseMessage()` |
| 13 | Hệ thống lưu message role="assistant" với: answer, data, sql, executionTime, chart | `chatMessageRepository.save()` |
| 14 | Hệ thống cập nhật session status = "ready" | `analysisSessionRepository.update()` |
| 15 | Hệ thống trả về response cho Frontend | `AnalysisController.sendMessage()` |

### Luồng Strategic Question (Câu hỏi chiến lược)

Khi câu hỏi match các pattern như: "đề xuất", "chiến lược", "phân tích", "tại sao", "insight"...

| Bước | Mô tả |
|------|-------|
| 1 | Decompose câu hỏi thành 2-5 sub-queries với mục đích riêng | 
| 2 | Execute tất cả sub-queries song song |
| 3 | Gọi AI Reasoning Layer để phân tích kết quả tổng hợp |
| 4 | Generate strategic response với: summary, insights, strategy, recommendations |
| 5 | Tạo multiple charts (tối đa 3) cho các query results |
| 6 | Lưu metadata: `isStrategicAnalysis`, `queryCount`, `confidence`, `charts[]` |

### Luồng ngoại lệ

#### 1. AI không hiểu câu hỏi / Câu hỏi mơ hồ

| Điều kiện | Xử lý |
|-----------|-------|
| Confidence < 0.7 | Hệ thống trả về clarification message |
| Câu hỏi quá ngắn/vague | `checkUnrelatedQuestion()` detect và yêu cầu làm rõ |
| Câu hỏi không liên quan đến data | Trả về message hướng dẫn với danh sách columns có sẵn |

**Response mẫu:**
```json
{
  "role": "assistant",
  "content": "Bạn có thể mô tả rõ hơn được không? Bạn muốn xem tổng doanh thu, doanh thu theo ngày/tháng, hay doanh thu theo sản phẩm/khách hàng?",
  "data": [],
  "executionTime": 0
}
```

#### 2. SQL không hợp lệ / Lỗi thực thi

| Điều kiện | Xử lý |
|-----------|-------|
| SQL syntax error | `generateSQLWithRetry()` retry tối đa 2 lần với context lỗi |
| Column/table không tồn tại | AI được cung cấp schema chính xác để tránh lỗi này |
| Query timeout | DuckDB executor có retry mechanism với exponential backoff |

#### 3. Không có kết quả

| Điều kiện | Xử lý |
|-----------|-------|
| Result set rỗng | Trả về message: "Không tìm thấy dữ liệu nào phù hợp với yêu cầu của bạn. Bạn có thể thử với điều kiện khác nhé! 🔍" |
| Chart không phù hợp | `detectAndFormatChart()` trả về null nếu data không đủ để visualize |

### Response Format

```json
{
  "success": true,
  "data": {
    "role": "assistant",
    "content": "Mình tìm thấy **10 kết quả** cho bạn! 📋\n\n📌 **Điểm nổi bật:**\n• Cao nhất: **Khách hàng ABC** với Doanh thu = **150,000,000**\n• Thấp nhất: **Khách hàng XYZ** với Doanh thu = **50,000,000**\n\n📈 Mình đã tạo biểu đồ cột để bạn dễ hình dung hơn nhé!",
    "sqlQuery": "SELECT customer_name, SUM(revenue) as total_revenue FROM session_1_data GROUP BY customer_name ORDER BY total_revenue DESC LIMIT 10",
    "queryResultPreview": [...],
    "queryResultCount": 10,
    "executionTimeMs": 45,
    "chartType": "bar",
    "chartData": {
      "type": "bar",
      "title": "Top 10 Khách hàng theo Doanh thu",
      "xAxis": "customer_name",
      "yAxis": "total_revenue",
      "xAxisLabel": "Tên khách hàng",
      "yAxisLabel": "Tổng doanh thu",
      "config": { "sortBy": "value", "sortOrder": "desc" },
      "confidence": 0.92
    }
  }
}
```

---

## 2. Use-case: Tạo báo cáo

### Thông tin chung

| Thuộc tính | Mô tả |
|------------|-------|
| **Tên use-case** | Tạo báo cáo phân tích |
| **Mô tả** | Cho phép User tạo báo cáo phân tích tự động (summary/detailed/executive) dựa trên thống kê dataset, insights tự động phát hiện và nội dung do AI generate. Báo cáo bao gồm: executive summary, key findings, data quality analysis, recommendations và suggested queries. |
| **Tác nhân** | Người dùng (User) |
| **Tiền điều kiện** | 1. Người dùng đã đăng nhập thành công<br>2. Session đã được tạo và có dữ liệu (status = "ready")<br>3. Session đã có column statistics được tính toán |
| **Hậu điều kiện** | 1. Report được lưu vào bảng `analysis_reports` với đầy đủ sections<br>2. User có thể xem report hoặc export ra JSON |

### Luồng sự kiện chính

```
POST /api/analysis/sessions/:id/reports
Body: { "reportType": "detailed" }
```

| Bước | Mô tả | Component |
|------|-------|-----------|
| 1 | User mở session và chọn chức năng Generate Report | Frontend |
| 2 | User chọn loại báo cáo: `summary`, `detailed`, `executive`, hoặc `custom` | Frontend |
| 3 | Hệ thống validate session tồn tại | `ReportGeneratorService.generateReport()` |
| 4 | Hệ thống thu thập dữ liệu đầu vào: | |
| 4.1 | - Session overview (totalRows, totalColumns, completeness, qualityScore) | `AnalysisSessionService.getSessionOverview()` |
| 4.2 | - Column statistics (nullPercentage, uniqueCount, min/max/mean) | `SessionColumnEntity` |
| 4.3 | - Auto-detected insights (outliers, missing data, distributions) | `InsightGeneratorService.getInsights()` |
| 4.4 | - Chat history (10 câu hỏi gần nhất của user) | `chatMessageRepository.find()` |
| 5 | Hệ thống gọi Groq AI để generate nội dung báo cáo | `generateAIReport()` |
| 6 | AI trả về: executiveSummary, keyFindings, dataQualityAnalysis, recommendations, suggestedQueries, conclusion | `report-ai.service.ts` |
| 7 | Hệ thống build sections dựa trên report type | `buildSections()` |
| 8 | Hệ thống lưu report vào `analysis_reports` với format JSON | `analysisReportRepository.save()` |
| 9 | Hệ thống trả về report cho Frontend | `AnalysisController.generateReport()` |

### Report Types và Sections

| Report Type | Sections bao gồm |
|-------------|------------------|
| **summary** | executive_summary, overview, insights (nếu có), recommendations, suggested_queries, conclusion |
| **detailed** | Tất cả sections của summary + data_quality, columns (thống kê chi tiết từng cột) |
| **executive** | executive_summary, overview, data_quality, recommendations, conclusion |
| **custom** | User chọn sections: overview, insights, statistics |

### AI-Generated Content

| Field | Mô tả |
|-------|-------|
| `executiveSummary` | Tóm tắt 2-3 câu cho management |
| `keyFindings` | Array 3-5 phát hiện quan trọng với số liệu cụ thể |
| `dataQualityAnalysis` | Phân tích chất lượng dữ liệu, missing values, outliers |
| `recommendations` | Array đề xuất với priority (high/medium/low), title, description, action |
| `suggestedQueries` | Array 3-5 câu hỏi gợi ý để phân tích sâu hơn |
| `conclusion` | Kết luận tổng quan |

### Luồng ngoại lệ

#### 1. Session không tồn tại

```json
{
  "success": false,
  "message": "Session not found"
}
```

#### 2. AI generate thất bại

| Điều kiện | Xử lý |
|-----------|-------|
| Groq API error | `generateFallbackReport()` tạo report cơ bản từ statistics |
| JSON parse error | Fallback report với thông tin có sẵn |

**Fallback report bao gồm:**
- Basic statistics từ session
- Key findings từ column statistics
- Default recommendations dựa trên data quality

### Response Format

```json
{
  "success": true,
  "data": {
    "id": 12,
    "reportType": "detailed",
    "title": "Báo cáo phân tích chi tiết - Sales Analysis Q4 2024",
    "format": "json",
    "generatedAt": "2024-12-22T10:30:00Z",
    "sections": [
      {
        "type": "executive_summary",
        "title": "Tóm tắt",
        "content": {
          "summary": "Dataset chứa 10,000 bản ghi với 15 cột, độ hoàn thiện 95.5%...",
          "keyFindings": [
            "Doanh thu tập trung chủ yếu ở Q4",
            "Top 10 khách hàng chiếm 45% tổng doanh thu"
          ]
        }
      },
      {
        "type": "overview",
        "title": "Tổng quan Dataset",
        "content": {
          "totalRows": 10000,
          "totalColumns": 15,
          "completeness": 95.5,
          "qualityScore": 87.3
        }
      },
      {
        "type": "recommendations",
        "title": "Đề xuất",
        "content": {
          "recommendations": [
            {
              "priority": "high",
              "title": "Xử lý outliers",
              "action": "Kiểm tra và xử lý 23 giá trị outlier trong cột revenue"
            }
          ]
        }
      }
    ],
    "aiContent": {
      "executiveSummary": "...",
      "keyFindings": [...],
      "recommendations": [...],
      "conclusion": "..."
    }
  }
}
```

### Export Report

```
GET /api/analysis/reports/:reportId/export/json
```

Response: JSON file download với headers:
- `Content-Type: application/json`
- `Content-Disposition: attachment; filename="report-12.json"`

---

## Sequence Diagrams

### Chatbot Q&A Flow

```
User -> Frontend: Nhập câu hỏi
Frontend -> API: POST /sessions/:id/chat
API -> ChatbotService: sendMessage()
ChatbotService -> DB: Save user message
ChatbotService -> NL2SQL: generateSQLWithRetry()
NL2SQL -> Groq AI: Convert to SQL
Groq AI -> NL2SQL: SQL + confidence
NL2SQL -> ChatbotService: SQL result
ChatbotService -> DuckDB: Execute SQL
DuckDB -> ChatbotService: Query results
ChatbotService -> ChartService: recommendChart()
ChartService -> Groq AI: Analyze data
Groq AI -> ChartService: Chart recommendation
ChartService -> ChatbotService: Chart data
ChatbotService -> DB: Save assistant message
ChatbotService -> API: Response
API -> Frontend: JSON response
Frontend -> User: Display results + chart
```

### Report Generation Flow

```
User -> Frontend: Click Generate Report
Frontend -> API: POST /sessions/:id/reports
API -> ReportService: generateReport()
ReportService -> SessionService: getSessionOverview()
ReportService -> InsightService: getInsights()
ReportService -> DB: getChatHistory()
ReportService -> ReportAI: generateAIReport()
ReportAI -> Groq AI: Generate content
Groq AI -> ReportAI: AI content
ReportAI -> ReportService: Report content
ReportService -> ReportService: buildSections()
ReportService -> DB: Save report
ReportService -> API: Report entity
API -> Frontend: JSON response
Frontend -> User: Display report
```
