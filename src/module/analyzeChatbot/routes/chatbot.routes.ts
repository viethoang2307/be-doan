import { Router } from "express"
import { ChatbotController } from "../controllers/chatbot.controller"

const router = Router()

// Health check
router.get("/healthz", ChatbotController.healthCheck)

// API endpoints
router.get("/api/schema", ChatbotController.getSchema)
router.post("/api/query", ChatbotController.processQuery)
router.get("/api/examples", ChatbotController.getExamples)
router.get("/api/metrics", ChatbotController.getMetrics)

export default router
