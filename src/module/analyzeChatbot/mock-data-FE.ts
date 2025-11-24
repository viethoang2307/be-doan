// Mock schema data
export const mockSchema = {
  tables: [
    {
      name: "sales",
      description: "Bảng dữ liệu bán hàng chứa thông tin về các giao dịch",
      columns: [
        { name: "id", type: "INTEGER", nullable: false, isPrimaryKey: true },
        { name: "customer_id", type: "INTEGER", nullable: false, isPrimaryKey: false },
        { name: "product_id", type: "INTEGER", nullable: false, isPrimaryKey: false },
        { name: "sale_date", type: "TIMESTAMP", nullable: false, isPrimaryKey: false },
        { name: "quantity", type: "INTEGER", nullable: false, isPrimaryKey: false },
        { name: "unit_price", type: "DECIMAL", nullable: false, isPrimaryKey: false },
        { name: "total_amount", type: "DECIMAL", nullable: false, isPrimaryKey: false },
        { name: "region", type: "VARCHAR", nullable: true, isPrimaryKey: false },
      ],
    },
    {
      name: "customers",
      description: "Thông tin khách hàng",
      columns: [
        { name: "id", type: "INTEGER", nullable: false, isPrimaryKey: true },
        { name: "name", type: "VARCHAR", nullable: false, isPrimaryKey: false },
        { name: "email", type: "VARCHAR", nullable: false, isPrimaryKey: false },
        { name: "phone", type: "VARCHAR", nullable: true, isPrimaryKey: false },
        { name: "country", type: "VARCHAR", nullable: false, isPrimaryKey: false },
        { name: "created_at", type: "TIMESTAMP", nullable: false, isPrimaryKey: false },
      ],
    },
    {
      name: "products",
      description: "Danh mục sản phẩm",
      columns: [
        { name: "id", type: "INTEGER", nullable: false, isPrimaryKey: true },
        { name: "name", type: "VARCHAR", nullable: false, isPrimaryKey: false },
        { name: "category", type: "VARCHAR", nullable: false, isPrimaryKey: false },
        { name: "price", type: "DECIMAL", nullable: false, isPrimaryKey: false },
        { name: "description", type: "TEXT", nullable: true, isPrimaryKey: false },
      ],
    },
  ],
}

// Mock data generator
const generateMockSalesData = () => {
  const data = []
  const regions = ["Hà Nội", "TP.HCM", "Đà Nẵng", "Cần Thơ", "Hải Phòng"]
  const months = ["2024-01", "2024-02", "2024-03", "2024-04", "2024-05", "2024-06"]

  for (let i = 0; i < 12; i++) {
    data.push({
      month: months[i % 6],
      region: regions[i % 5],
      revenue: Math.floor(Math.random() * 1000000) + 500000,
      orders: Math.floor(Math.random() * 500) + 100,
      customers: Math.floor(Math.random() * 200) + 50,
    })
  }

  return data
}

const generateTopProducts = () => {
  const products = ["Laptop Dell XPS 13", "iPhone 15 Pro", "Samsung Galaxy S24", "MacBook Air M2", "iPad Pro 12.9"]

  return products.map((product, index) => ({
    product_name: product,
    total_sales: Math.floor(Math.random() * 500000) + 100000,
    quantity_sold: Math.floor(Math.random() * 1000) + 200,
    rank: index + 1,
  }))
}

// Mock query processor
export const mockQueryProcessor = (query: string) => {
  const lowerQuery = query.toLowerCase()

  // Revenue queries
  if (lowerQuery.includes("doanh thu") || lowerQuery.includes("revenue")) {
    const data = generateMockSalesData()
    return {
      answer: `Dựa trên dữ liệu phân tích, tổng doanh thu trong 6 tháng đầu năm 2024 là ${data.reduce((sum, item) => sum + item.revenue, 0).toLocaleString()} VNĐ. Doanh thu cao nhất là ${Math.max(...data.map((item) => item.revenue)).toLocaleString()} VNĐ, thấp nhất là ${Math.min(...data.map((item) => item.revenue)).toLocaleString()} VNĐ.`,
      data: data,
      sql: `SELECT month, region, SUM(total_amount) as revenue, COUNT(*) as orders, COUNT(DISTINCT customer_id) as customers 
             FROM sales 
             WHERE sale_date >= '2024-01-01' AND sale_date < '2024-07-01' 
             GROUP BY month, region 
             ORDER BY month, revenue DESC`,
      executionTime: Math.floor(Math.random() * 200) + 50,
      chart: {
        type: "bar",
        title: "Doanh thu theo tháng và khu vực",
        description: "Biểu đồ cột thể hiện doanh thu của từng khu vực theo tháng",
        xAxis: "month",
        yAxis: "revenue",
      },
    }
  }

  // Top products queries
  if (lowerQuery.includes("top") && (lowerQuery.includes("sản phẩm") || lowerQuery.includes("product"))) {
    const data = generateTopProducts()
    return {
      answer: `Top 5 sản phẩm bán chạy nhất: ${data.map((item) => `${item.rank}. ${item.product_name} (${item.quantity_sold.toLocaleString()} sản phẩm)`).join(", ")}. Tổng doanh thu từ 5 sản phẩm này là ${data.reduce((sum, item) => sum + item.total_sales, 0).toLocaleString()} VNĐ.`,
      data: data,
      sql: `SELECT p.name as product_name, SUM(s.total_amount) as total_sales, SUM(s.quantity) as quantity_sold,
             ROW_NUMBER() OVER (ORDER BY SUM(s.total_amount) DESC) as rank
             FROM sales s 
             JOIN products p ON s.product_id = p.id 
             GROUP BY p.id, p.name 
             ORDER BY total_sales DESC 
             LIMIT 5`,
      executionTime: Math.floor(Math.random() * 150) + 30,
      chart: {
        type: "pie",
        title: "Top 5 sản phẩm bán chạy nhất",
        description: "Biểu đồ tròn thể hiện tỷ lệ doanh thu của các sản phẩm hàng đầu",
        xAxis: "product_name",
        yAxis: "total_sales",
      },
    }
  }

  // Customer trend queries
  if (lowerQuery.includes("khách hàng") || lowerQuery.includes("customer")) {
    const data = [
      { month: "2024-01", new_customers: 45, returning_customers: 120, total_customers: 165 },
      { month: "2024-02", new_customers: 52, returning_customers: 135, total_customers: 187 },
      { month: "2024-03", new_customers: 38, returning_customers: 142, total_customers: 180 },
      { month: "2024-04", new_customers: 61, returning_customers: 158, total_customers: 219 },
      { month: "2024-05", new_customers: 47, returning_customers: 163, total_customers: 210 },
      { month: "2024-06", new_customers: 55, returning_customers: 171, total_customers: 226 },
    ]

    return {
      answer: `Xu hướng khách hàng cho thấy sự tăng trưởng tích cực. Trung bình mỗi tháng có ${Math.round(data.reduce((sum, item) => sum + item.new_customers, 0) / data.length)} khách hàng mới và ${Math.round(data.reduce((sum, item) => sum + item.returning_customers, 0) / data.length)} khách hàng quay lại. Tháng có nhiều khách hàng nhất là tháng ${data.reduce((max, item) => (item.total_customers > max.total_customers ? item : max)).month} với ${data.reduce((max, item) => (item.total_customers > max.total_customers ? item : max)).total_customers} khách hàng.`,
      data: data,
      sql: `SELECT DATE_TRUNC('month', sale_date) as month,
             COUNT(DISTINCT CASE WHEN c.created_at >= DATE_TRUNC('month', sale_date) THEN s.customer_id END) as new_customers,
             COUNT(DISTINCT CASE WHEN c.created_at < DATE_TRUNC('month', sale_date) THEN s.customer_id END) as returning_customers,
             COUNT(DISTINCT s.customer_id) as total_customers
             FROM sales s 
             JOIN customers c ON s.customer_id = c.id 
             WHERE sale_date >= '2024-01-01' AND sale_date < '2024-07-01'
             GROUP BY DATE_TRUNC('month', sale_date) 
             ORDER BY month`,
      executionTime: Math.floor(Math.random() * 180) + 40,
      chart: {
        type: "line",
        title: "Xu hướng khách hàng theo tháng",
        description: "Biểu đồ đường thể hiện sự thay đổi số lượng khách hàng qua các tháng",
        xAxis: "month",
        yAxis: "total_customers",
      },
    }
  }

  // Default response
  const data = generateMockSalesData().slice(0, 6)
  return {
    answer: `Tôi đã phân tích dữ liệu dựa trên câu hỏi "${query}". Kết quả cho thấy có ${data.length} bản ghi dữ liệu liên quan. Để có câu trả lời chính xác hơn, bạn có thể hỏi cụ thể về doanh thu, sản phẩm, hoặc khách hàng.`,
    data: data,
    sql: `SELECT * FROM sales WHERE sale_date >= '2024-01-01' LIMIT 6`,
    executionTime: Math.floor(Math.random() * 100) + 25,
    chart: {
      type: "bar",
      title: "Dữ liệu tổng quan",
      description: "Biểu đồ tổng quan về dữ liệu được truy vấn",
      xAxis: "month",
      yAxis: "revenue",
    },
  }
}
