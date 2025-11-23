/**
 * Test Data Cleaning Functions
 */

import { DuckDBExecutor } from "./src/module/analyzeChatbot/database/duckdb-executor"
import { DataCleaner } from "./src/module/analyzeChatbot/cleaning/data-cleaner"
import * as fs from "fs"
import * as path from "path"

// Create test data directory
const testDataDir = path.join(__dirname, "test-data")
if (!fs.existsSync(testDataDir)) {
  fs.mkdirSync(testDataDir, { recursive: true })
}

/**
 * Create sample dirty CSV data
 */
function createDirtyCSV(): string {
  const csvPath = path.join(testDataDir, "dirty-data.csv")

  const csvContent = `id,customer_name,email,amount,order_date,status
1,  John Doe  ,JOHN@EXAMPLE.COM,100.50,2024-01-15,completed
2,jane smith,jane@example.com,200.00,2024-01-16,PENDING
3,  Bob Wilson  ,bob@EXAMPLE.com,  150.75  ,2024-01-17,completed
4,,,,,
5,Alice Brown,alice@example.com,300.00,2024-01-18,completed
6,  John Doe  ,JOHN@EXAMPLE.COM,100.50,2024-01-15,completed
7,Charlie Davis,charlie@example.com,,2024-01-19,pending
8,  ,empty@example.com,50.00,2024-01-20,cancelled
9,Eve Martinez,eve@example.com,400.00,,completed
10,Frank Lee,frank@example.com,250.00,2024-01-21,COMPLETED
11,  John Doe  ,JOHN@EXAMPLE.COM,100.50,2024-01-15,completed
12,Grace Kim,grace@example.com,175.25,2024-01-22,pending
13,,,,,
14,Henry Zhang,henry@example.com,500.00,2024-01-23,completed
15,  Ivy Chen  ,IVY@EXAMPLE.COM,  125.00  ,2024-01-24,  PENDING  `

  fs.writeFileSync(csvPath, csvContent)
  console.log(`✅ Created dirty CSV: ${csvPath}`)

  return csvPath
}

/**
 * Main test function
 */
async function testDataCleaning() {
  console.log("\n" + "=".repeat(80))
  console.log("🧪 Testing Data Cleaning Functions")
  console.log("=".repeat(80))

  try {
    // 1. Create dirty CSV
    console.log("\n📝 Step 1: Creating dirty test data...")
    const csvPath = createDirtyCSV()

    // 2. Initialize DuckDB
    console.log("\n🔧 Step 2: Initializing DuckDB...")
    const executor = new DuckDBExecutor(":memory:")
    await executor.initialize()

    // 3. Load dirty data
    console.log("\n📥 Step 3: Loading dirty data...")
    await executor.exec(`
      CREATE TABLE raw_data AS 
      SELECT * FROM read_csv_auto('${csvPath}');
    `)

    // Show original data
    console.log("\n📊 Original Data:")
    const originalData = await executor.all("SELECT * FROM raw_data")
    console.log(`   Rows: ${originalData.length}`)
    console.log("   Sample rows:")
    originalData.slice(0, 5).forEach((row: any) => {
      // Convert BigInt to string for JSON
      const rowStr = JSON.stringify(row, (key, value) =>
        typeof value === "bigint" ? value.toString() : value
      )
      console.log(`   - ${rowStr}`)
    })

    // Check for issues
    console.log("\n🔍 Analyzing data issues...")

    // Count nulls
    const nullCount = await executor.all(`
      SELECT COUNT(*) as count FROM raw_data 
      WHERE customer_name IS NULL OR email IS NULL OR amount IS NULL
    `)
    console.log(`   ⚠️  Rows with nulls: ${nullCount[0].count}`)

    // Count duplicates
    const totalRows = await executor.all(`SELECT COUNT(*) as count FROM raw_data`)
    const distinctRows = await executor.all(`
      SELECT COUNT(*) as count FROM (SELECT DISTINCT * FROM raw_data)
    `)
    const dupCount = [{ count: totalRows[0].count - distinctRows[0].count }]
    console.log(`   ⚠️  Duplicate rows: ${dupCount[0].count}`)

    // Count empty rows
    const emptyCount = await executor.all(`
      SELECT COUNT(*) as count FROM raw_data 
      WHERE customer_name IS NULL AND email IS NULL AND amount IS NULL
    `)
    console.log(`   ⚠️  Empty rows: ${emptyCount[0].count}`)

    // 4. Test cleaning with different options
    console.log("\n" + "=".repeat(80))
    console.log("🧹 Test 1: Basic Cleaning (remove duplicates + trim)")
    console.log("=".repeat(80))

    const cleaner1 = new DataCleaner(executor)
    const result1 = await cleaner1.cleanData("raw_data", {
      removeDuplicates: true,
      trimWhitespace: true,
      handleMissingValues: "keep",
    })

    console.log("\n📊 Results:")
    console.log(`   Original rows: ${result1.originalRowCount}`)
    console.log(`   Cleaned rows: ${result1.cleanedRowCount}`)
    console.log(`   Rows removed: ${result1.rowsRemoved}`)
    console.log("\n   Issues fixed:")
    result1.issues.forEach((issue) => {
      console.log(`   - ${issue.type}: ${issue.count} (${issue.action})`)
    })

    // Show cleaned data
    const cleanedData1 = await executor.all(`SELECT * FROM ${result1.cleanedTableName}`)
    console.log("\n   Sample cleaned rows:")
    cleanedData1.slice(0, 3).forEach((row: any) => {
      const rowStr = JSON.stringify(row, (key, value) =>
        typeof value === "bigint" ? value.toString() : value
      )
      console.log(`   - ${rowStr}`)
    })

    // 5. Test with remove nulls
    console.log("\n" + "=".repeat(80))
    console.log("🧹 Test 2: Aggressive Cleaning (remove nulls + duplicates)")
    console.log("=".repeat(80))

    const cleaner2 = new DataCleaner(executor)
    const result2 = await cleaner2.cleanData("raw_data", {
      removeDuplicates: true,
      trimWhitespace: true,
      handleMissingValues: "remove",
      standardizeText: true,
    })

    console.log("\n📊 Results:")
    console.log(`   Original rows: ${result2.originalRowCount}`)
    console.log(`   Cleaned rows: ${result2.cleanedRowCount}`)
    console.log(`   Rows removed: ${result2.rowsRemoved}`)
    console.log("\n   Issues fixed:")
    result2.issues.forEach((issue) => {
      console.log(`   - ${issue.type}: ${issue.count} (${issue.action})`)
    })

    // Show cleaned data
    const cleanedData2 = await executor.all(`SELECT * FROM ${result2.cleanedTableName}`)
    console.log("\n   Sample cleaned rows:")
    cleanedData2.slice(0, 3).forEach((row: any) => {
      const rowStr = JSON.stringify(row, (key, value) =>
        typeof value === "bigint" ? value.toString() : value
      )
      console.log(`   - ${rowStr}`)
    })

    // 6. Test with fill nulls
    console.log("\n" + "=".repeat(80))
    console.log("🧹 Test 3: Fill Missing Values")
    console.log("=".repeat(80))

    const cleaner3 = new DataCleaner(executor)
    const result3 = await cleaner3.cleanData("raw_data", {
      removeDuplicates: true,
      trimWhitespace: true,
      handleMissingValues: "fill",
    })

    console.log("\n📊 Results:")
    console.log(`   Original rows: ${result3.originalRowCount}`)
    console.log(`   Cleaned rows: ${result3.cleanedRowCount}`)
    console.log(`   Rows removed: ${result3.rowsRemoved}`)
    console.log("\n   Issues fixed:")
    result3.issues.forEach((issue) => {
      console.log(`   - ${issue.type}: ${issue.count} (${issue.action})`)
    })

    // 7. Export cleaned data
    console.log("\n📤 Step 4: Exporting cleaned data...")

    const cleanedCSVPath = path.join(testDataDir, "cleaned-data.csv")
    await cleaner2.exportToCSV(result2.cleanedTableName, cleanedCSVPath)
    console.log(`   ✅ Exported to CSV: ${cleanedCSVPath}`)

    const cleanedParquetPath = path.join(testDataDir, "cleaned-data.parquet")
    await cleaner2.exportToParquet(result2.cleanedTableName, cleanedParquetPath)
    console.log(`   ✅ Exported to Parquet: ${cleanedParquetPath}`)

    // 8. Verify exported data
    console.log("\n✅ Step 5: Verifying exported data...")
    await executor.exec(`
      CREATE TABLE verified AS 
      SELECT * FROM read_csv_auto('${cleanedCSVPath}');
    `)
    const verifiedCount = await executor.all("SELECT COUNT(*) as count FROM verified")
    console.log(`   Verified row count: ${verifiedCount[0].count}`)

    // Summary
    console.log("\n" + "=".repeat(80))
    console.log("📊 SUMMARY")
    console.log("=".repeat(80))
    console.log(`
Original Data:
  - Rows: ${result1.originalRowCount}
  - Issues: Duplicates, nulls, whitespace, inconsistent text

After Basic Cleaning:
  - Rows: ${result1.cleanedRowCount}
  - Removed: ${result1.rowsRemoved}
  - Quality: ${((result1.cleanedRowCount / result1.originalRowCount) * 100).toFixed(1)}%

After Aggressive Cleaning:
  - Rows: ${result2.cleanedRowCount}
  - Removed: ${result2.rowsRemoved}
  - Quality: ${((result2.cleanedRowCount / result2.originalRowCount) * 100).toFixed(1)}%

After Fill Missing:
  - Rows: ${result3.cleanedRowCount}
  - Removed: ${result3.rowsRemoved}
  - Quality: ${((result3.cleanedRowCount / result3.originalRowCount) * 100).toFixed(1)}%
`)

    console.log("✅ All tests passed!")

    // Cleanup
    executor.close()
  } catch (error) {
    console.error("\n❌ Test failed:", error)
    process.exit(1)
  }
}

// Run tests
testDataCleaning()
