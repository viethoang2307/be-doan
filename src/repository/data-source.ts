import 'reflect-metadata'
import { DataSource } from 'typeorm'
export const AppDataSource = new DataSource({
  type: 'postgres',
  host: 'localhost', // DB host
  port: 5432, // default PostgreSQL port
  username: 'postgres', // username bạn vừa tạo
  password: '123456', // password
  database: 'doan', // tên database

  synchronize: true, // Chỉ dùng cho dev, production nên để false
  logging: false,
  entities: [__dirname + '/../models/entity/*.entity.{ts,js}'], // Đường dẫn tới các entity
  migrations: [],
  subscribers: []
})
