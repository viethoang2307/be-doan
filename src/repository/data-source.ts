import { config } from '@/config'
import 'reflect-metadata'
import { DataSource } from 'typeorm'
export const AppDataSource = new DataSource({
  type: 'postgres',
  url: config.DATABASE_URI,
  synchronize: true, // Chỉ dùng cho dev, production nên để false
  logging: false,
  entities: [__dirname + '/../models/entity/*.entity.{ts,js}'], // Đường dẫn tới các entity
  migrations: [],
  subscribers: []
})
