import dotenv from 'dotenv'
dotenv.config()
export const config = {
  PORT: process.env.PORT,

  //   JWT
  REFRESH_TOKEN_SECRET: process.env.REFRESH_SECRET || 'refresh-secret-key',
  REFRESH_TOKEN_EXP: process.env.REFRESH_EXP || '30d',
  ACCESS_TOKEN_SECRET: process.env.ACCESS_TOKEN_SECRET || 'access-secret-key',
  ACCESS_TOKEN_EXP: process.env.ACCESS_TOKEN_EXP || '7d',

  // Database
  DATABASE_URI: process.env.DATABASE_URI
}
