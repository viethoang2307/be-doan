// Các hằng số dùng chung trong dự án
const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  INTERNAL_SERVER_ERROR: 500
} as const

const MESSAGES = {
  USER_NOT_FOUND: 'User not found',
  INVALID_TOKEN: 'Invalid or expired token',
  ACCESS_DENIED: 'You do not have permission to access this resource',
  SERVER_ERROR: 'Something went wrong, please try again later'
} as const

const ENV = {
  JWT_SECRET: process.env.JWT_SECRET || 'defaultSecretKey',
  TOKEN_EXPIRE: '1h'
}
export default {
  HTTP_STATUS,
  MESSAGES,
  ENV
}
