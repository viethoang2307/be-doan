import Groq from "groq-sdk"
import { LRUCache } from "lru-cache"
import type { DatabaseSchema } from "../schema"

interface NL2SQLRequest {
  query: string
  schema: DatabaseSchema
  conversationHistory?: Array<{ role: "user" | "assistant"; content: string }>
}

interface NL2SQLResponse {
  status: "success" | "error" | "clarification"
  sql?: string
  explanation?: string
  error?: string
  clarificationQuestion?: string
  confidence?: number
}

const sqlCache = new LRUCache<string, NL2SQLResponse>({
  max: 500,
  ttl: 1000 * 60 * 30, // 30 minutes
})

let groqClient: Groq | null = null

export async function initializeNL2SQL(): Promise<void> {
  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) {
    throw new Error("GROQ_API_KEY environment variable is required")
  }

  groqClient = new Groq({ apiKey })
  console.log("[nl2sql] NL2SQL engine initialized")
}

function buildSchemaPrompt(schema: DatabaseSchema): string {
  let prompt = "# Database Schema\n\n"

  for (const table of schema.tables) {
    prompt += `## Table: ${table.name}\n`
    if (table.rowCount) {
      prompt += `Rows: ${table.rowCount}\n`
    }
    prompt += "Columns:\n"

    for (const col of table.columns) {
      const nullable = col.nullable ? "NULL" : "NOT NULL"
      const pk = col.isPrimary ? " (PRIMARY KEY)" : ""
      prompt += `  - ${col.name}: ${col.type} ${nullable}${pk}\n`
    }
    prompt += "\n"
  }

  return prompt
}

function buildSystemPrompt(schema: DatabaseSchema): string {
  const schemaInfo = buildSchemaPrompt(schema)

  return `You are an expert SQL query generator for DuckDB. Your task is to convert natural language questions into valid DuckDB SQL queries.

${schemaInfo}

# Instructions:
1. Analyze the user's question carefully
2. Identify which tables and columns are needed
3. Generate a valid DuckDB SQL query
4. Provide a brief explanation of what the query does
5. If the question is ambiguous, ask for clarification

# Response Format:
You must respond with a JSON object in this exact format:
{
  "status": "success" | "clarification",
  "sql": "SELECT ... FROM ...",
  "explanation": "This query calculates...",
  "confidence": 0.95,
  "clarificationQuestion": "Did you mean...?" (only if status is clarification)
}

# Rules:
- Use DuckDB syntax (not PostgreSQL or MySQL specific features)
- Always use proper table and column names from the schema
- Add appropriate WHERE clauses for filters
- Use JOINs when multiple tables are needed
- Add ORDER BY and LIMIT when appropriate
- Handle Vietnamese and English queries
- If confidence < 0.7, ask for clarification
- Return only valid JSON, no markdown code blocks

# Examples:
User: "tổng doanh thu"
Response: {"status":"success","sql":"SELECT SUM(total_amount) as total_revenue FROM orders","explanation":"Calculates total revenue by summing all order amounts","confidence":0.95}

User: "top 10 khách hàng"
Response: {"status":"success","sql":"SELECT customer_name, COUNT(*) as order_count FROM orders GROUP BY customer_name ORDER BY order_count DESC LIMIT 10","explanation":"Shows top 10 customers by number of orders","confidence":0.9}

User: "doanh thu"
Response: {"status":"clarification","clarificationQuestion":"Bạn muốn xem tổng doanh thu, doanh thu theo thời gian, hay doanh thu theo sản phẩm?","confidence":0.5}
`
}

export async function generateSQL(request: NL2SQLRequest): Promise<NL2SQLResponse> {
  const { query, schema, conversationHistory = [] } = request

  // Check cache
  const cacheKey = `${query}:${schema.timestamp}`
  const cached = sqlCache.get(cacheKey)
  if (cached) {
    console.log("[nl2sql] Cache hit")
    return cached
  }

  if (!groqClient) {
    throw new Error("NL2SQL not initialized. Call initializeNL2SQL() first")
  }

  try {
    const systemPrompt = buildSystemPrompt(schema)

    const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
      { role: "system", content: systemPrompt },
      ...conversationHistory,
      { role: "user", content: query },
    ]

    console.log(`[nl2sql] Generating SQL for: "${query}"`)

    const response = await groqClient.chat.completions.create({
      model: "llama-3.3-70b-versatile", // Latest free model (Nov 2024)
      messages,
      temperature: 0.1, // Low temperature for consistent SQL generation
      max_tokens: 1000,
      response_format: { type: "json_object" },
    })

    const content = response.choices[0]?.message?.content?.trim()
    if (!content) {
      throw new Error("No response content from Groq")
    }
    const result = JSON.parse(content) as NL2SQLResponse

    // Validate response
    if (!result.status) {
      throw new Error("Invalid response format: missing status")
    }

    if (result.status === "success" && !result.sql) {
      throw new Error("Invalid response format: missing sql")
    }

    // Cache successful results
    if (result.status === "success") {
      sqlCache.set(cacheKey, result)
    }

    console.log(`[nl2sql] Generated SQL (confidence: ${result.confidence})`)
    return result
  } catch (error) {
    console.error("[nl2sql] Error generating SQL:", error)
    const message = error instanceof Error ? error.message : "Unknown error"

    return {
      status: "error",
      error: `Failed to generate SQL: ${message}`,
    }
  }
}

export async function generateSQLWithRetry(
  request: NL2SQLRequest,
  maxRetries = 2,
): Promise<NL2SQLResponse> {
  let lastError: string | undefined

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    const result = await generateSQL(request)

    if (result.status !== "error") {
      return result
    }

    lastError = result.error
    console.log(`[nl2sql] Attempt ${attempt} failed, retrying...`)

    // Wait before retry
    if (attempt < maxRetries) {
      await new Promise((resolve) => setTimeout(resolve, 1000 * attempt))
    }
  }

  return {
    status: "error",
    error: lastError || "Failed after multiple retries",
  }
}
