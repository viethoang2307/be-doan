import { authenticateToken } from '@/middleware/auth.middleware'
import { AnalysisController } from '@/module/analyzeChatbot/controllers/analysis.controller'
import express from 'express'
import { container } from 'tsyringe'

const router = express.Router()
const analysisController = container.resolve(AnalysisController)

// ==================== SESSION MANAGEMENT ====================

// Create session
router.post('/api/analysis/sessions', authenticateToken, analysisController.createSession)

// Get user's sessions
router.get('/api/analysis/sessions', authenticateToken, analysisController.getUserSessions)

// Get session details
router.get('/api/analysis/sessions/:id', authenticateToken, analysisController.getSession)

// Get session overview with statistics
router.get('/api/analysis/sessions/:id/overview', authenticateToken, analysisController.getSessionOverview)

// Get column details
router.get('/api/analysis/sessions/:id/columns', authenticateToken, analysisController.getColumns)

// Close session
router.delete('/api/analysis/sessions/:id', authenticateToken, analysisController.closeSession)

// ==================== CHAT ====================

// Send message to AI chatbot
router.post('/api/analysis/sessions/:id/chat', authenticateToken, analysisController.sendMessage)

// Get chat history
router.get('/api/analysis/sessions/:id/messages', authenticateToken, analysisController.getChatHistory)

// Get query suggestions
router.get('/api/analysis/sessions/:id/suggestions', authenticateToken, analysisController.getSuggestions)

// ==================== REPORTS ====================

// Generate report
router.post('/api/analysis/sessions/:id/reports', authenticateToken, analysisController.generateReport)

// Get all reports for session
router.get('/api/analysis/sessions/:id/reports', authenticateToken, analysisController.getReports)

// Get report by ID
router.get('/api/analysis/reports/:reportId', authenticateToken, analysisController.getReport)

// Export report
router.get('/api/analysis/reports/:reportId/export/:format', authenticateToken, analysisController.exportReport)

export default router
