import { TagController } from '@/module/tag/controllers/tag.controller'
import express from 'express'
import { container } from 'tsyringe'
const router = express.Router()

const tagController = container.resolve(TagController)

/**
 * @swagger
 * /api/tags:
 *   get:
 *     summary: Get list of all tags
 *     tags: [Tag]
 *     responses:
 *       200:
 *         description: List of tags retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: integer
 *                         description: Tag ID
 *                         example: 1
 *                       name:
 *                         type: string
 *                         description: Tag name
 *                         example: "Machine Learning"
 *                 message:
 *                   type: string
 *                   example: "Lay danh sach tags thanh cong"
 *       400:
 *         description: Bad request
 */
router.get('/api/tags', tagController.getAllTags)

export default router

