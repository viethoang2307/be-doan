import { authenticateToken } from '@/middleware/auth.middleware'
import { AnalysisController } from '@/module/analyzeChatbot/controllers/analysis.controller'
import express from 'express'
import { container } from 'tsyringe'

const router = express.Router()
const analysisController = container.resolve(AnalysisController)

/**
 * @swagger
 * /api/analysis/sessions:
 *   post:
 *     summary: Create a new analysis session
 *     tags: [Analysis]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - datasetId
 *             properties:
 *               datasetId:
 *                 type: number
 *                 example: 123
 *               sessionName:
 *                 type: string
 *                 example: "Sales Analysis Q4 2024"
 *               autoClean:
 *                 type: boolean
 *                 default: false
 *               cleaningOptions:
 *                 type: object
 *                 properties:
 *                   removeDuplicates:
 *                     type: boolean
 *                   trimWhitespace:
 *                     type: boolean
 *                   handleMissingValues:
 *                     type: string
 *                     enum: [remove, fill, keep]
 *     responses:
 *       200:
 *         description: Session created successfully
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 */
router.post('/api/analysis/sessions', authenticateToken, analysisController.createSession)

/**
 * @swagger
 * /api/analysis/sessions:
 *   get:
 *     summary: Get user's analysis sessions
 *     tags: [Analysis]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Sessions retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get('/api/analysis/sessions', authenticateToken, analysisController.getUserSessions)

/**
 * @swagger
 * /api/analysis/sessions/{id}:
 *   get:
 *     summary: Get session details
 *     tags: [Analysis]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Session retrieved successfully
 *       404:
 *         description: Session not found
 */
router.get('/api/analysis/sessions/:id', authenticateToken, analysisController.getSession)

/**
 * @swagger
 * /api/analysis/sessions/{id}/overview:
 *   get:
 *     summary: Get session overview with statistics
 *     tags: [Analysis]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Overview retrieved successfully
 */
router.get('/api/analysis/sessions/:id/overview', authenticateToken, analysisController.getSessionOverview)

/**
 * @swagger
 * /api/analysis/sessions/{id}/columns:
 *   get:
 *     summary: Get column details and statistics
 *     tags: [Analysis]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *       - in: query
 *         name: columnName
 *         schema:
 *           type: string
 *         description: Optional - filter by column name
 *     responses:
 *       200:
 *         description: Column details retrieved successfully
 */
router.get('/api/analysis/sessions/:id/columns', authenticateToken, analysisController.getColumns)

/**
 * @swagger
 * /api/analysis/sessions/{id}/clean:
 *   post:
 *     summary: Apply data cleaning to session
 *     tags: [Analysis]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - cleaningOptions
 *             properties:
 *               cleaningOptions:
 *                 type: object
 *                 properties:
 *                   removeDuplicates:
 *                     type: boolean
 *                   trimWhitespace:
 *                     type: boolean
 *                   handleMissingValues:
 *                     type: string
 *                     enum: [remove, fill, keep]
 *     responses:
 *       200:
 *         description: Cleaning applied successfully
 */
router.post('/api/analysis/sessions/:id/clean', authenticateToken, analysisController.applyDataCleaning)

/**
 * @swagger
 * /api/analysis/sessions/{id}:
 *   delete:
 *     summary: Close and delete session
 *     tags: [Analysis]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Session closed successfully
 */
router.delete('/api/analysis/sessions/:id', authenticateToken, analysisController.closeSession)

/**
 * @swagger
 * /api/analysis/sessions/{id}/chat:
 *   post:
 *     summary: Send message to AI chatbot
 *     tags: [Analysis Chat]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - message
 *             properties:
 *               message:
 *                 type: string
 *                 example: "Show me top 10 customers by revenue"
 *     responses:
 *       200:
 *         description: Message processed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   properties:
 *                     role:
 *                       type: string
 *                       example: "assistant"
 *                     content:
 *                       type: string
 *                     sqlQuery:
 *                       type: string
 *                     queryResultPreview:
 *                       type: array
 *                     chartType:
 *                       type: string
 *                     chartData:
 *                       type: object
 */
router.post('/api/analysis/sessions/:id/chat', authenticateToken, analysisController.sendMessage)

/**
 * @swagger
 * /api/analysis/sessions/{id}/messages:
 *   get:
 *     summary: Get chat history
 *     tags: [Analysis Chat]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *     responses:
 *       200:
 *         description: Chat history retrieved successfully
 */
router.get('/api/analysis/sessions/:id/messages', authenticateToken, analysisController.getChatHistory)

/**
 * @swagger
 * /api/analysis/sessions/{id}/query:
 *   post:
 *     summary: Execute SQL query directly
 *     tags: [Analysis Chat]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - sqlQuery
 *             properties:
 *               sqlQuery:
 *                 type: string
 *                 example: "SELECT * FROM session_123 LIMIT 10"
 *     responses:
 *       200:
 *         description: Query executed successfully
 */
router.post('/api/analysis/sessions/:id/query', authenticateToken, analysisController.executeQuery)

/**
 * @swagger
 * /api/analysis/sessions/{id}/suggestions:
 *   get:
 *     summary: Get AI-powered query suggestions with difficulty levels
 *     tags: [Analysis Chat]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *       - in: query
 *         name: difficulty
 *         schema:
 *           type: string
 *           enum: [easy, medium, hard, expert]
 *         description: Filter by difficulty level
 *     responses:
 *       200:
 *         description: Suggestions generated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   properties:
 *                     all:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           question:
 *                             type: string
 *                           description:
 *                             type: string
 *                           difficulty:
 *                             type: string
 *                             enum: [easy, medium, hard, expert]
 *                           difficultyLabel:
 *                             type: string
 *                           category:
 *                             type: string
 *                           categoryLabel:
 *                             type: string
 *                           expectedComplexity:
 *                             type: string
 *                     byDifficulty:
 *                       type: object
 *                       properties:
 *                         easy:
 *                           type: object
 *                         medium:
 *                           type: object
 *                         hard:
 *                           type: object
 *                         expert:
 *                           type: object
 *                     total:
 *                       type: integer
 */
router.get('/api/analysis/sessions/:id/suggestions', authenticateToken, analysisController.getSuggestions)

/**
 * @swagger
 * /api/analysis/sessions/{id}/insights/generate:
 *   post:
 *     summary: Generate insights for session
 *     tags: [Analysis Insights]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Insights generated successfully
 */
router.post('/api/analysis/sessions/:id/insights/generate', authenticateToken, analysisController.generateInsights)

/**
 * @swagger
 * /api/analysis/sessions/{id}/insights:
 *   get:
 *     summary: Get insights for session
 *     tags: [Analysis Insights]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *       - in: query
 *         name: severity
 *         schema:
 *           type: string
 *       - in: query
 *         name: insightType
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Insights retrieved successfully
 */
router.get('/api/analysis/sessions/:id/insights', authenticateToken, analysisController.getInsights)

/**
 * @swagger
 * /api/analysis/sessions/{id}/reports:
 *   post:
 *     summary: Generate report for session
 *     tags: [Analysis Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - reportType
 *             properties:
 *               reportType:
 *                 type: string
 *                 enum: [summary, detailed, custom]
 *               title:
 *                 type: string
 *               sections:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       200:
 *         description: Report generated successfully
 */
router.post('/api/analysis/sessions/:id/reports', authenticateToken, analysisController.generateReport)

/**
 * @swagger
 * /api/analysis/sessions/{id}/reports:
 *   get:
 *     summary: Get all reports for session
 *     tags: [Analysis Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Reports retrieved successfully
 */
router.get('/api/analysis/sessions/:id/reports', authenticateToken, analysisController.getReports)

/**
 * @swagger
 * /api/analysis/reports/{reportId}:
 *   get:
 *     summary: Get report by ID
 *     tags: [Analysis Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: reportId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Report retrieved successfully
 */
router.get('/api/analysis/reports/:reportId', authenticateToken, analysisController.getReport)

/**
 * @swagger
 * /api/analysis/reports/{reportId}/export/{format}:
 *   get:
 *     summary: Export report in specified format
 *     tags: [Analysis Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: reportId
 *         required: true
 *         schema:
 *           type: integer
 *       - in: path
 *         name: format
 *         required: true
 *         schema:
 *           type: string
 *           enum: [json]
 *     responses:
 *       200:
 *         description: Report exported successfully
 */
router.get('/api/analysis/reports/:reportId/export/:format', authenticateToken, analysisController.exportReport)

export default router
