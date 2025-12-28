// @ts-nocheck
/* eslint-disable */
// prettier-ignore
import "reflect-metadata";
/* eslint-enable */

import { gcsConfig } from '@/config/gcs.config'
import { swaggerSpec, swaggerUi } from '@/config/swagger'
import authRoutes from '@/module/auth/routes/auth.route'
import challengeRoutes from '@/module/challenges/routes/challengeRoutes'
import itemRoutes from '@/module/challenges/routes/itemRoutes'
import datasetRoutes from '@/module/dataset/routes/dataset.route'
import orderRoutes from '@/module/order/routes/order.route'
import reviewRoutes from '@/module/review/routes/review.route'
import tagRoutes from '@/module/tag/routes/tag.route'
import userRoutes from '@/module/users/routes/userRoutes'
import walletRoutes from '@/module/wallet/routes/wallet.route'
import wishlistRoutes from '@/module/wishlist/routes/wishlist.route'
import analysisRoutes from '@/module/analyzeChatbot/routes/analysis.route'
import { connectDB } from '@/repository/db'
import cors from 'cors'
import express from 'express'
import { ChallengeCronService } from '@/module/challenges/services/ChallengeCronService'

const app = express()
const port = process.env.PORT || 8080

// Middleware
app.use(cors())
app.use(express.json({ limit: '50mb' }))
app.use(express.urlencoded({ extended: true, limit: '50mb' }))

// Swagger Documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec))
// Routes
// app.get('/', (req: Request, res: Response) => {
//   const user: UserEntity = userRepository.create({ name: 'John Doe', email: 'hihi', id: 1 })
//   userRepository.save(user)
//   buildResponse(res, { data: user, message: 'ok' })
// })
// Email routes
// app.use('/api/v1/', emailRoutes);
app.use('', authRoutes)
app.use('', userRoutes)
app.use('', datasetRoutes)
app.use('', orderRoutes)
app.use('', reviewRoutes)
app.use('', wishlistRoutes)
app.use('', tagRoutes)
app.use('', walletRoutes)
app.use('', analysisRoutes)
app.use('/api/v1/challenges', challengeRoutes)
app.use('/items', itemRoutes)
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

// Initialize GCS
try {
  gcsConfig.initialize()
  console.log('GCS configuration initialized successfully')
} catch (error) {
  console.error('Failed to initialize GCS:', error instanceof Error ? error.message : 'Unknown error')
  console.warn('Application will continue but dataset file uploads will fail')
}

// Initialize shared DuckDB
;(async () => {
  const { initializeSharedDuckDB } = await import('@/module/analyzeChatbot/database/duckdb-shared')
  try {
    await initializeSharedDuckDB()
    console.log('✅ Shared DuckDB initialized successfully')
  } catch (error) {
    console.error('⚠️  Failed to initialize shared DuckDB:', error instanceof Error ? error.message : 'Unknown error')
  }
})()

// Initialize NL2SQL (GROQ AI)
;(async () => {
  const { initializeNL2SQL } = await import('@/module/analyzeChatbot/ai/nl2sql.service')
  try {
    await initializeNL2SQL()
    console.log('✅ NL2SQL (GROQ AI) initialized successfully')
  } catch (error) {
    console.error('⚠️  Failed to initialize NL2SQL:', error instanceof Error ? error.message : 'Unknown error')
    console.warn('Application will continue but AI chatbot features will not work')
  }
})()

// Initialize Embedding Intent Classifier (for fast intent detection)
;(async () => {
  const { initializeEmbeddings } = await import('@/module/analyzeChatbot/ai/embedding-intent-classifier.service')
  try {
    await initializeEmbeddings()
    console.log('✅ Embedding Intent Classifier initialized successfully')
  } catch (error) {
    console.error('⚠️  Failed to initialize Embedding Classifier:', error instanceof Error ? error.message : 'Unknown error')
    console.warn('Application will continue but intent classification may be slower')
  }
})()

// Initialize challenge finalization cronjob
const challengeCronService = new ChallengeCronService()

// Connect to database and start server
connectDB()
  .then(() => {
    // Start cronjob
    challengeCronService.start()
    
    // Process any ended challenges on startup
    challengeCronService.processEndedChallengesNow()
      .catch(err => console.error('Error processing ended challenges on startup:', err))

    app.listen(port, () => {
      console.log(`Server running on port ${port}`)
    })
  })
  .catch((error) => {
    console.error('Failed to connect to database:', error)
    process.exit(1)
  })
