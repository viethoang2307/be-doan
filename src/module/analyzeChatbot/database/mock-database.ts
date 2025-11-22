// Mock database generator - creates sample Parquet-like schema for demo
import type { DuckDBExecutor } from "./duckdb-executor"
import type { SQLiteExecutor } from "./sqlite-executor"

type DatabaseExecutor = DuckDBExecutor | SQLiteExecutor

export interface MockTable {
  name: string
  columns: Array<{
    name: string
    type: "INTEGER" | "DOUBLE" | "TEXT" | "DATE" | "TIMESTAMP"
  }>
  data: Record<string, unknown>[]
}

/**
 * Create mock Parquet tables simulating e-commerce data
 */
export function createMockDatabase(): MockTable[] {
  return [
    {
      name: "customers",
      columns: [
        { name: "customer_id", type: "INTEGER" },
        { name: "name", type: "TEXT" },
        { name: "email", type: "TEXT" },
        { name: "country", type: "TEXT" },
        { name: "created_at", type: "DATE" },
      ],
      data: [
        {
          customer_id: 1,
          name: "Alice Johnson",
          email: "alice@example.com",
          country: "USA",
          created_at: "2024-01-15",
        },
        {
          customer_id: 2,
          name: "Bob Smith",
          email: "bob@example.com",
          country: "Canada",
          created_at: "2024-02-20",
        },
        {
          customer_id: 3,
          name: "Carol White",
          email: "carol@example.com",
          country: "UK",
          created_at: "2024-03-10",
        },
      ],
    },
    {
      name: "products",
      columns: [
        { name: "product_id", type: "INTEGER" },
        { name: "name", type: "TEXT" },
        { name: "category", type: "TEXT" },
        { name: "price", type: "DOUBLE" },
        { name: "stock", type: "INTEGER" },
      ],
      data: [
        { product_id: 1, name: "Laptop", category: "Electronics", price: 999.99, stock: 50 },
        { product_id: 2, name: "Mouse", category: "Electronics", price: 29.99, stock: 200 },
        { product_id: 3, name: "Desk Chair", category: "Furniture", price: 199.99, stock: 80 },
        { product_id: 4, name: "Monitor", category: "Electronics", price: 299.99, stock: 100 },
        { product_id: 5, name: "Keyboard", category: "Electronics", price: 79.99, stock: 150 },
      ],
    },
    {
      name: "orders",
      columns: [
        { name: "order_id", type: "INTEGER" },
        { name: "customer_id", type: "INTEGER" },
        { name: "total_amount", type: "DOUBLE" },
        { name: "order_date", type: "DATE" },
        { name: "status", type: "TEXT" },
      ],
      data: [
        { order_id: 1, customer_id: 1, total_amount: 1299.97, order_date: "2024-05-01", status: "completed" },
        { order_id: 2, customer_id: 2, total_amount: 329.97, order_date: "2024-05-05", status: "completed" },
        { order_id: 3, customer_id: 3, total_amount: 1079.96, order_date: "2024-05-10", status: "pending" },
        { order_id: 4, customer_id: 1, total_amount: 199.99, order_date: "2024-05-15", status: "completed" },
      ],
    },
    {
      name: "order_items",
      columns: [
        { name: "order_item_id", type: "INTEGER" },
        { name: "order_id", type: "INTEGER" },
        { name: "product_id", type: "INTEGER" },
        { name: "quantity", type: "INTEGER" },
        { name: "unit_price", type: "DOUBLE" },
      ],
      data: [
        { order_item_id: 1, order_id: 1, product_id: 1, quantity: 1, unit_price: 999.99 },
        { order_item_id: 2, order_id: 1, product_id: 2, quantity: 1, unit_price: 29.99 },
        { order_item_id: 3, order_id: 2, product_id: 2, quantity: 11, unit_price: 29.99 },
        { order_item_id: 4, order_id: 3, product_id: 1, quantity: 1, unit_price: 999.99 },
        { order_item_id: 5, order_id: 3, product_id: 4, quantity: 1, unit_price: 299.99 },
      ],
    },
  ]
}

/**
 * Initialize mock tables in database
 */
export async function initializeMockDatabase(executor: DatabaseExecutor): Promise<void> {
  const mockTables = createMockDatabase()

  console.log("[v0] Initializing mock database with sample Parquet-like schema...")

  try {
    // Ensure executor is initialized
    await executor.initialize()

    for (const mockTable of mockTables) {
      // Drop existing table if any
      try {
        await executor.exec(`DROP TABLE IF EXISTS ${mockTable.name}`)
      } catch (e) {
        // Ignore
      }

      // Create table
      const columnDefs = mockTable.columns.map((col) => `${col.name} ${col.type}`).join(", ")
      await executor.exec(`CREATE TABLE ${mockTable.name} (${columnDefs})`)

      // Insert data
      if (mockTable.data.length > 0) {
        const keys = Object.keys(mockTable.data[0])
        
        for (const row of mockTable.data) {
          const values = keys.map((k) => {
            const val = row[k]
            if (typeof val === "string") return `'${val.replace(/'/g, "''")}'`
            if (val === null || val === undefined) return "NULL"
            return val
          }).join(", ")
          
          await executor.exec(`INSERT INTO ${mockTable.name} (${keys.join(", ")}) VALUES (${values})`)
        }
      }

      console.log(
        `[v0] Created table: ${mockTable.name} (${mockTable.columns.length} columns, ${mockTable.data.length} rows)`,
      )
    }

    console.log("[v0] Mock database initialized successfully")
  } catch (err) {
    console.error("[v0] Mock database initialization failed:", err)
    throw err
  }
}
