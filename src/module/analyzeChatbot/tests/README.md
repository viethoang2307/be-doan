# Analysis Chatbot Tests

## Setup

1. Đảm bảo server đang chạy:
```bash
npm run dev
```

2. Set environment variables trong `.env`:
```env
TEST_BASE_URL=http://localhost:8080
TEST_AUTH_TOKEN=your_jwt_token_here
TEST_DATASET_ID=1
```

## Run Tests

### Full API Test Suite
```bash
npx ts-node -r tsconfig-paths/register src/module/analyzeChatbot/tests/api-test.ts
```

### Quick Test (Single Endpoint)
```bash
npx ts-node -r tsconfig-paths/register src/module/analyzeChatbot/tests/quick-test.ts
```

## Test Coverage

### 1. Session Management
- ✅ Create Session
- ✅ Get User Sessions
- ✅ Get Session Details
- ✅ Get Session Overview
- ✅ Get Columns
- ✅ Apply Data Cleaning
- ✅ Close Session

### 2. AI Chat
- ✅ Send Message (English)
- ✅ Send Message (Vietnamese)
- ✅ Get Chat History
- ✅ Get Chat History with Limit
- ✅ Execute SQL Query
- ✅ Get Suggestions

### 3. Insights
- ✅ Generate Insights
- ✅ Get Insights
- ✅ Get Insights with Filters

### 4. Reports
- ✅ Generate Report
- ✅ Get Reports
- ✅ Get Report by ID
- ✅ Export Report

### 5. Error Handling
- ✅ Invalid Session ID
- ✅ Missing Message
- ✅ Invalid SQL Query
- ✅ Unauthorized Request

## Getting JWT Token

Để lấy JWT token cho testing, bạn có thể:

1. Login qua API:
```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com", "password": "password123"}'
```

2. Copy token từ response và set vào `TEST_AUTH_TOKEN`

## Expected Output

```
============================================================
🧪 Analysis Chatbot API Tests
============================================================
Base URL: http://localhost:8080
Dataset ID: 1
============================================================

📁 1. SESSION MANAGEMENT TESTS

✅ Create Session (1234ms)
   Created session ID: 1
✅ Get User Sessions (45ms)
   Found 3 sessions
...

============================================================
📋 TEST SUMMARY
============================================================

✅ Passed: 20
❌ Failed: 0
⏱️  Total Duration: 15234ms
📊 Success Rate: 100.0%

============================================================
```
