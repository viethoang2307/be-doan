import type { Request, Response } from "express"
import { z } from "zod"
import { ChatbotService } from "../services/chatbot.service"
import type { QueryRequest } from "../interfaces/chatbot.interface"

// Request validation schemas
const QueryRequestSchema = z.object({
  query: z.string().min(1),
  datasetId: z.string().optional().default("default"),
  userId: z.string().optional(),
})

export class ChatbotController {
  /**
   * Health check endpoint
   */
  static healthCheck(_req: Request, res: Response): void {
    res.json({ 
      status: "ok", 
      initialized: ChatbotService.isServiceInitialized(),
      timestamp: new Date().toISOString() 
    })
  }

  /**
   * Get database schema
   */
  static async getSchema(_req: Request, res: Response): Promise<void> {
    try {
      const schema = ChatbotService.getSchema()
      res.json(schema)
    } catch (err) {
      res.status(503).json({
        error: "Service not initialized",
        message: err instanceof Error ? err.message : "Unknown error"
      })
    }
  }

  /**
   * Process natural language query
   */
  static async processQuery(req: Request, res: Response): Promise<void> {
    try {
      // Validate request
      const validation = QueryRequestSchema.safeParse(req.body)
      if (!validation.success) {
        res.status(400).json({
          status: "error",
          error: "Invalid request",
          details: validation.error.issues,
        })
        return
      }

      const queryRequest: QueryRequest = validation.data

      // Process query
      const result = await ChatbotService.processQuery(queryRequest)
      
      res.json(result)

    } catch (err) {
      console.error("[query] Error:", err)
      res.status(500).json({
        status: "error",
        error: `Server error: ${err instanceof Error ? err.message : "Unknown error"}`,
      })
    }
  }

  /**
   * Get example queries
   */
  static async getExamples(_req: Request, res: Response): Promise<void> {
    try {
      const examples = ChatbotService.getExamples()
      res.json(examples)
    } catch (err) {
      res.status(503).json({
        error: "Service not initialized"
      })
    }
  }

  /**
   * Get service metrics
   */
  static getMetrics(_req: Request, res: Response): void {
    const metrics = ChatbotService.getMetrics()
    res.json(metrics)
  }
}
