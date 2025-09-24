// db.ts
import { AppDataSource } from '@/repository/data-source'

export const connectDB = async () => {
  try {
    await AppDataSource.initialize()
    console.log('✅ Postgres SQL connected!')
  } catch (error) {
    console.error('❌ Postgres SQL connection error:', error)
    process.exit(1)
  }
}
