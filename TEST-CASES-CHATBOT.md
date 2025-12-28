

## Chức năng 1.2: Phân tích dữ liệu (Chatbot)

### Giao diện

| Mã | Mục đích kiểm thử | Các bước thực hiện | Kết quả mong muốn | Chrome | Edge | Kết quả | Mã lỗi | Ghi chú |
|---|---|---|---|---|---|---|---|---|
| TC_CHAT_UI_001 | Kiểm tra hiển thị giao diện chat | 1. Tạo session 2. Vào trang chat | Hiển thị: Input chat, Nút gửi, Khu vực messages, Sidebar dataset info | | | | | |
| TC_CHAT_UI_002 | Kiểm tra hiển thị message user/bot | 1. Gửi câu hỏi | User message bên phải, Bot message bên trái với avatar | | | | | |
| TC_CHAT_UI_003 | Kiểm tra hiển thị loading | 1. Gửi câu hỏi 2. Quan sát chờ | Hiển thị typing indicator hoặc skeleton | | | | | |
| TC_CHAT_UI_004 | Kiểm tra hiển thị SQL query | 1. Gửi câu hỏi query | Hiển thị SQL đã generate (expand/collapse) | | | | | |
| TC_CHAT_UI_005 | Kiểm tra hiển thị execution time | 1. Gửi câu hỏi | Hiển thị thời gian thực thi query | | | | | |
| TC_CHAT_UI_006 | Kiểm tra responsive mobile | 1. Resize < 768px | Chat full width, sidebar collapse | | | | | |

### Chức năng - Truy vấn cơ bản

| Mã | Mục đích kiểm thử | Các bước thực hiện | Kết quả mong muốn | Chrome | Edge | Kết quả | Mã lỗi | Ghi chú |
|---|---|---|---|---|---|---|---|---|
| TC_CHAT_Q_001 | Kiểm tra COUNT | 1. Hỏi "Có bao nhiêu khách hàng?" | Trả về số lượng chính xác | | | | | |
| TC_CHAT_Q_002 | Kiểm tra SUM | 1. Hỏi "Tổng doanh thu là bao nhiêu?" | Trả về tổng chính xác, format số VND | | | | | |
| TC_CHAT_Q_003 | Kiểm tra AVG | 1. Hỏi "Trung bình giá trị đơn hàng" | Trả về giá trị trung bình | | | | | |
| TC_CHAT_Q_004 | Kiểm tra MIN/MAX | 1. Hỏi "Đơn hàng lớn nhất là bao nhiêu?" | Trả về giá trị max | | | | | |
| TC_CHAT_Q_005 | Kiểm tra Top N | 1. Hỏi "Top 10 sản phẩm bán chạy" | Trả về đúng 10 items, có chart/table | | | | | |
| TC_CHAT_Q_006 | Kiểm tra Top N với số khác | 1. Hỏi "Top 5 khách hàng" | Trả về đúng 5 items | | | | | |
| TC_CHAT_Q_007 | Kiểm tra GROUP BY | 1. Hỏi "Doanh thu theo từng tháng" | Trả về data grouped by month | | | | | |
| TC_CHAT_Q_008 | Kiểm tra GROUP BY nhiều cột | 1. Hỏi "Doanh thu theo vùng và danh mục" | Trả về data grouped by 2 columns | | | | | |
| TC_CHAT_Q_009 | Kiểm tra WHERE filter text | 1. Hỏi "Khách hàng ở Hà Nội" | Trả về data filter đúng | | | | | |
| TC_CHAT_Q_010 | Kiểm tra WHERE filter số | 1. Hỏi "Đơn hàng trên 1 triệu" | Trả về data có giá trị > 1000000 | | | | | |
| TC_CHAT_Q_011 | Kiểm tra WHERE filter ngày | 1. Hỏi "Đơn hàng trong tháng 1/2024" | Trả về data trong khoảng thời gian | | | | | |
| TC_CHAT_Q_012 | Kiểm tra multiple conditions | 1. Hỏi "Đơn hàng trên 1 triệu ở Hà Nội" | Trả về data thỏa cả 2 điều kiện | | | | | |
| TC_CHAT_Q_013 | Kiểm tra ORDER BY | 1. Hỏi "Sắp xếp khách hàng theo doanh thu giảm dần" | Trả về data sorted DESC | | | | | |
| TC_CHAT_Q_014 | Kiểm tra DISTINCT | 1. Hỏi "Có bao nhiêu loại sản phẩm khác nhau?" | Trả về số unique values | | | | | |
| TC_CHAT_Q_015 | Kiểm tra liệt kê data | 1. Hỏi "Cho xem 10 dòng đầu tiên" | Trả về 10 rows đầu tiên | | | | | |

### Chức năng - Phân tích chiến lược

| Mã | Mục đích kiểm thử | Các bước thực hiện | Kết quả mong muốn | Chrome | Edge | Kết quả | Mã lỗi | Ghi chú |
|---|---|---|---|---|---|---|---|---|
| TC_CHAT_S_001 | Kiểm tra hỏi "Tại sao" | 1. Hỏi "Tại sao doanh thu giảm?" | Trả về phân tích nguyên nhân với data support | | | | | |
| TC_CHAT_S_002 | Kiểm tra hỏi "Làm sao để" | 1. Hỏi "Làm sao để tăng doanh thu?" | Trả về recommendations cụ thể | | | | | |
| TC_CHAT_S_003 | Kiểm tra hỏi insight | 1. Hỏi "Insight từ dữ liệu này" | Trả về key insights từ data | | | | | |
| TC_CHAT_S_004 | Kiểm tra hỏi xu hướng | 1. Hỏi "Xu hướng doanh thu 6 tháng qua" | Trả về trend analysis với chart | | | | | |
| TC_CHAT_S_005 | Kiểm tra hỏi so sánh | 1. Hỏi "So sánh Q1 và Q2" | Trả về comparison với insights | | | | | |
| TC_CHAT_S_006 | Kiểm tra hỏi dự đoán | 1. Hỏi "Dự đoán doanh thu tháng tới" | Trả về forecast với confidence | | | | | |
| TC_CHAT_S_007 | Kiểm tra phân tích toàn diện | 1. Hỏi "Phân tích toàn diện dataset" | Trả về multiple insights, charts, recommendations | | | | | |

### Chức năng - Hỏi về dataset

| Mã | Mục đích kiểm thử | Các bước thực hiện | Kết quả mong muốn | Chrome | Edge | Kết quả | Mã lỗi | Ghi chú |
|---|---|---|---|---|---|---|---|---|
| TC_CHAT_M_001 | Kiểm tra hỏi tổng quan dataset | 1. Hỏi "Dataset này có gì?" | Trả về: Số dòng, số cột, loại data | | | | | |
| TC_CHAT_M_002 | Kiểm tra hỏi danh sách cột | 1. Hỏi "Có những cột nào?" | Trả về list columns với data types | | | | | |
| TC_CHAT_M_003 | Kiểm tra hỏi giải thích cột | 1. Hỏi "Giải thích cột revenue" | Trả về: Ý nghĩa, data type, null%, unique count | | | | | |
| TC_CHAT_M_004 | Kiểm tra hỏi hướng dẫn | 1. Hỏi "Tôi có thể hỏi gì?" | Trả về gợi ý câu hỏi phù hợp với dataset | | | | | |

### Chức năng - Conversation & Context

| Mã | Mục đích kiểm thử | Các bước thực hiện | Kết quả mong muốn | Chrome | Edge | Kết quả | Mã lỗi | Ghi chú |
|---|---|---|---|---|---|---|---|---|
| TC_CHAT_C_001 | Kiểm tra context follow-up | 1. Hỏi "Top 10 KH" 2. Hỏi "Họ mua gì?" | Query 2 hiểu "họ" = top 10 KH từ query 1 | | | | | |
| TC_CHAT_C_002 | Kiểm tra context "cái đó" | 1. Hỏi "Doanh thu tháng 1" 2. Hỏi "So với tháng 2 thì sao?" | Hiểu context so sánh với tháng 1 | | | | | |
| TC_CHAT_C_003 | Kiểm tra chào hỏi | 1. Gửi "Xin chào" | Trả lời chào hỏi thân thiện, giới thiệu khả năng | | | | | |
| TC_CHAT_C_004 | Kiểm tra off-topic | 1. Hỏi "Thời tiết hôm nay?" | Từ chối lịch sự, hướng về phân tích data | | | | | |
| TC_CHAT_C_005 | Kiểm tra câu hỏi mơ hồ | 1. Gửi "hả?" hoặc "???" | Yêu cầu làm rõ câu hỏi | | | | | |
| TC_CHAT_C_006 | Kiểm tra tiếng Anh | 1. Hỏi "Total revenue by category" | Trả về kết quả đúng, hỗ trợ English | | | | | |
| TC_CHAT_C_007 | Kiểm tra tiếng Việt không dấu | 1. Hỏi "tong doanh thu" | Hiểu và trả về kết quả đúng | | | | | |

### Chức năng - Edge cases & Error handling

| Mã | Mục đích kiểm thử | Các bước thực hiện | Kết quả mong muốn | Chrome | Edge | Kết quả | Mã lỗi | Ghi chú |
|---|---|---|---|---|---|---|---|---|
| TC_CHAT_E_001 | Kiểm tra query không có kết quả | 1. Hỏi với filter không match data | Trả về thông báo "Không tìm thấy dữ liệu" | | | | | |
| TC_CHAT_E_002 | Kiểm tra cột không tồn tại | 1. Hỏi về cột không có trong dataset | Trả về thông báo lỗi thân thiện | | | | | |
| TC_CHAT_E_003 | Kiểm tra query phức tạp quá | 1. Hỏi query rất phức tạp | Trả về kết quả hoặc yêu cầu đơn giản hóa | | | | | |
| TC_CHAT_E_004 | Kiểm tra input rất dài | 1. Gửi message > 1000 ký tự | Xử lý được hoặc thông báo giới hạn | | | | | |
| TC_CHAT_E_005 | Kiểm tra special characters | 1. Gửi message có emoji, special chars | Xử lý được, không crash | | | | | |

### An toàn thông tin

| Mã | Mục đích kiểm thử | Các bước thực hiện | Kết quả mong muốn | Chrome | Edge | Kết quả | Mã lỗi | Ghi chú |
|---|---|---|---|---|---|---|---|---|
| TC_CHAT_SEC_001 | Kiểm tra SQL injection | 1. Gửi "'; DROP TABLE users; --" | Không execute malicious SQL | | | | | |
| TC_CHAT_SEC_002 | Kiểm tra XSS | 1. Gửi "<script>alert('xss')</script>" | Script không execute, hiển thị như text | | | | | |
| TC_CHAT_SEC_003 | Kiểm tra auth required | 1. Gọi API không có token | Trả về 401 Unauthorized | | | | | |

---

## Chức năng 1.3: Biểu đồ (Chart)

### Giao diện

| Mã | Mục đích kiểm thử | Các bước thực hiện | Kết quả mong muốn | Chrome | Edge | Kết quả | Mã lỗi | Ghi chú |
|---|---|---|---|---|---|---|---|---|
| TC_CHART_UI_001 | Kiểm tra hiển thị Bar chart | 1. Hỏi "Doanh thu theo danh mục" | Hiển thị bar chart với title, legend, axes labels | | | | | |
| TC_CHART_UI_002 | Kiểm tra hiển thị Line chart | 1. Hỏi "Xu hướng theo tháng" | Hiển thị line chart với trend line, data points | | | | | |
| TC_CHART_UI_003 | Kiểm tra hiển thị Pie chart | 1. Hỏi "Tỷ lệ phần trăm theo vùng" | Hiển thị pie/donut chart với labels, percentages | | | | | |
| TC_CHART_UI_004 | Kiểm tra hiển thị Table | 1. Hỏi "Liệt kê 20 đơn hàng" | Hiển thị table với columns, rows, pagination | | | | | |
| TC_CHART_UI_005 | Kiểm tra responsive chart | 1. Resize browser | Chart tự động resize theo container | | | | | |

### Chức năng

| Mã | Mục đích kiểm thử | Các bước thực hiện | Kết quả mong muốn | Chrome | Edge | Kết quả | Mã lỗi | Ghi chú |
|---|---|---|---|---|---|---|---|---|
| TC_CHART_FUNC_001 | Kiểm tra auto recommend chart type | 1. Hỏi query với time series data | Tự động recommend Line chart | | | | | |
| TC_CHART_FUNC_002 | Kiểm tra auto recommend cho categorical | 1. Hỏi query với categorical data | Tự động recommend Bar chart | | | | | |
| TC_CHART_FUNC_003 | Kiểm tra no chart cho single value | 1. Hỏi "Tổng doanh thu" | Không hiển thị chart, chỉ số liệu | | | | | |
| TC_CHART_FUNC_004 | Kiểm tra display name trên axes | 1. Hỏi query với columns có display name | Axes hiển thị display name thay vì column name | | | | | |
| TC_CHART_FUNC_005 | Kiểm tra multiple charts cho strategic | 1. Hỏi "Phân tích toàn diện" | Hiển thị nhiều charts (trend, breakdown) | | | | | |

---

## Chức năng 1.4: Tạo báo cáo (Report)

### Giao diện

| Mã | Mục đích kiểm thử | Các bước thực hiện | Kết quả mong muốn | Chrome | Edge | Kết quả | Mã lỗi | Ghi chú |
|---|---|---|---|---|---|---|---|---|
| TC_RPT_UI_001 | Kiểm tra hiển thị nút tạo báo cáo | 1. Vào trang phân tích | Hiển thị nút "Tạo báo cáo" hoặc "Export Report" | | | | | |
| TC_RPT_UI_002 | Kiểm tra hiển thị dialog tạo báo cáo | 1. Click nút tạo báo cáo | Hiển thị dialog với: Tên báo cáo, Mô tả, Options | | | | | |
| TC_RPT_UI_003 | Kiểm tra hiển thị progress tạo báo cáo | 1. Click tạo báo cáo 2. Quan sát | Hiển thị progress: "Đang phân tích...", "Đang tạo charts..." | | | | | |
| TC_RPT_UI_004 | Kiểm tra hiển thị báo cáo hoàn thành | 1. Tạo báo cáo thành công | Hiển thị báo cáo với: Title, Summary, Charts, Insights | | | | | |
| TC_RPT_UI_005 | Kiểm tra hiển thị danh sách báo cáo | 1. Truy cập trang reports | Hiển thị list reports với: Tên, Ngày tạo, Status | | | | | |

### Chức năng

| Mã | Mục đích kiểm thử | Các bước thực hiện | Kết quả mong muốn | Chrome | Edge | Kết quả | Mã lỗi | Ghi chú |
|---|---|---|---|---|---|---|---|---|
| TC_RPT_FUNC_001 | Kiểm tra tạo báo cáo tự động | 1. Click tạo báo cáo 2. Đợi hoàn thành | Báo cáo được tạo với: Executive summary, Key metrics, Charts, Insights | | | | | |
| TC_RPT_FUNC_002 | Kiểm tra AI generate insights | 1. Tạo báo cáo | AI tự động generate insights từ data | | | | | |
| TC_RPT_FUNC_003 | Kiểm tra AI generate recommendations | 1. Tạo báo cáo | AI tự động generate recommendations | | | | | |
| TC_RPT_FUNC_004 | Kiểm tra export PDF | 1. Tạo báo cáo 2. Click Export PDF | Download file PDF với đầy đủ nội dung | | | | | |
| TC_RPT_FUNC_005 | Kiểm tra lưu báo cáo | 1. Tạo báo cáo | Báo cáo được lưu vào database, có thể xem lại | | | | | |
| TC_RPT_FUNC_006 | Kiểm tra xóa báo cáo | 1. Click xóa báo cáo 2. Confirm | Báo cáo bị xóa khỏi danh sách | | | | | |

---

## Chức năng 1.5: Quản lý Session

### Giao diện

| Mã | Mục đích kiểm thử | Các bước thực hiện | Kết quả mong muốn | Chrome | Edge | Kết quả | Mã lỗi | Ghi chú |
|---|---|---|---|---|---|---|---|---|
| TC_SS_UI_001 | Kiểm tra hiển thị danh sách sessions | 1. Truy cập trang sessions | Hiển thị list sessions với: Tên, Dataset, Ngày tạo, Status | | | | | |
| TC_SS_UI_002 | Kiểm tra hiển thị session detail | 1. Click vào 1 session | Hiển thị: Thông tin dataset, Columns, Chat history | | | | | |

### Chức năng

| Mã | Mục đích kiểm thử | Các bước thực hiện | Kết quả mong muốn | Chrome | Edge | Kết quả | Mã lỗi | Ghi chú |
|---|---|---|---|---|---|---|---|---|
| TC_SS_FUNC_001 | Kiểm tra lưu chat history | 1. Gửi messages 2. Refresh trang | Chat history hiển thị lại đầy đủ | | | | | |
| TC_SS_FUNC_002 | Kiểm tra switch sessions | 1. Tạo 2 sessions 2. Switch qua lại | Mỗi session có data và history riêng | | | | | |
| TC_SS_FUNC_003 | Kiểm tra delete session | 1. Click delete 2. Confirm | Session bị xóa, redirect về trang chính | | | | | |
