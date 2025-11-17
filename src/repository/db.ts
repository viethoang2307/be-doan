// db.ts
import { AppDataSource } from '@/repository/data-source'

export const connectDB = async () => {
  try {
    await AppDataSource.initialize()
    // Set client encoding to UTF-8 after connection
    await AppDataSource.query("SET client_encoding TO 'UTF8'")
    console.log('✅ Postgres SQL connected!')
  } catch (error) {
    console.error('❌ Postgres SQL connection error:', error)
    process.exit(1)
  }
}
