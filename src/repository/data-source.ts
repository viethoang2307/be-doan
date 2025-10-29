import { config } from '@/config'
import 'reflect-metadata'
import { DataSource } from 'typeorm'
// Build database URL with UTF-8 encoding parameter
const databaseUrl = config.DATABASE_URI
  ? config.DATABASE_URI.includes('?')
    ? `${config.DATABASE_URI}&client_encoding=utf8`
    : `${config.DATABASE_URI}?client_encoding=utf8`
  : config.DATABASE_URI

export const AppDataSource = new DataSource({
  type: 'postgres',
  url: databaseUrl,
  synchronize: false, // Disabled to use manual schema management via init scripts
  logging: true, // Enable logging for debugging
  entities: [__dirname + '/../models/entity/*.entity.{ts,js}'], // Đường dẫn tới các entity
  migrations: [],
  subscribers: []
})
