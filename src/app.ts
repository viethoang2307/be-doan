import { buildResponse } from '@/exceptions/api'
import challengeRoutes from '@/module/challenges/routes/challengeRoutes'
import { UserEntity } from '@/models/entity/user.entity'
import { connectDB } from '@/repository/db'
import { userRepository } from '@/repository/repository'
import cors from 'cors'
import express, { Request, Response } from 'express'
import 'reflect-metadata'

const app = express()
const port = Number.parseInt(process.env.PORT ?? '3000', 10) || 3000

// Middleware
app.use(cors())
app.use(express.json())
app.use(express.urlencoded({ extended: true }))
// Routes
app.get('/', (req: Request, res: Response) => {
  const user: UserEntity = userRepository.create({ name: 'John Doe', email: 'hihi', id: 1 })
  userRepository.save(user)
  buildResponse(res, { data: user, message: 'ok' })
})

// Set UTF-8 charset for all responses
app.use((req, res, next) => {
  res.charset = 'utf-8'
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  next()
})

app.use('/api/v1/challenges', challengeRoutes)
// Email routes
// app.use('/api/v1/', emailRoutes);

// Error middleware
// app.use((err: any, req: any, res: any, next: any) => {
//   console.log(err);
//   if (err instanceof multer.MulterError) {
//     if (err.code === 'LIMIT_FILE_SIZE') {
//       return res.status(400).json({
//         success: false,
//         message: 'Kích cỡ file hơi lớn, mỗi file chỉ dưới 25MB, tham vừa thôi má -.-',
//       });
//     }
//     if (err.code === 'LIMIT_UNEXPECTED_FILE') {
//       return res.status(400).json({
//         success: false,
//         message: 'File này không hỗ trợ, xin thông cảm vì xài hàng free =(((',
//       });
//     }
//   }
//   return res.status(500).json({
//     success: false,
//     message: err.message,
//   });
// });

// Connect to MongoDB
connectDB()

app.listen(port, () => {
  console.log(`Server running on port ${port}`)
})
