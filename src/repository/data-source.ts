import { config } from '@/config'
import 'reflect-metadata'
import { DataSource } from 'typeorm'
export const AppDataSource = new DataSource({
  type: 'postgres',
  url: config.DATABASE_URI,
  synchronize: false, // Disabled to use manual schema management via init scripts
  logging: true, // Enable logging for debugging
  entities: [__dirname + '/../models/entity/*.entity.{ts,js}'], // Đường dẫn tới các entity
  migrations: [],
  subscribers: []
})
