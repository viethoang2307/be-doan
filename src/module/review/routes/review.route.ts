import { authenticateToken } from '@/middleware/auth.middleware'
import { ReviewController } from '@/module/review/controllers/review.controller'
import express from 'express'
import { container } from 'tsyringe'

const router = express.Router()

const reviewController = container.resolve(ReviewController)

/**
 * @swagger
 * /api/reviews:
 *   post:
 *     summary: Create a new review for a dataset
 *     tags: [Review]
 *     security:
 *       - bearerAuth: []
 *     description: Create a review. User must have a PAID order for the dataset to be able to review it. Each user can only create one review per dataset.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - datasetId
 *               - rating
 *               - comment
 *             properties:
 *               datasetId:
 *                 type: integer
 *                 description: ID of the dataset being reviewed
 *                 example: 1
 *               rating:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 5
 *                 description: Rating from 1 to 5
 *                 example: 5
 *               comment:
 *                 type: string
 *                 description: Review comment
 *                 example: "Great dataset! Very useful for my project."
 *     responses:
 *       200:
 *         description: Review created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 1
 *                     user_id:
 *                       type: integer
 *                       example: 1
 *                     dataset_id:
 *                       type: integer
 *                       example: 1
 *                     rating:
 *                       type: integer
 *                       example: 5
 *                     comment:
 *                       type: string
 *                       example: "Great dataset! Very useful for my project."
 *                     created_at:
 *                       type: string
 *                       format: date-time
 *                     user:
 *                       type: object
 *                       description: User who created the review
 *                     dataset:
 *                       type: object
 *                       description: Dataset being reviewed
 *                 message:
 *                   type: string
 *                   example: "Tao review thanh cong"
 *       400:
 *         description: Bad request - validation error or user hasn't purchased the dataset
 *       401:
 *         description: Unauthorized - token required
 */
router.post('/api/reviews', authenticateToken, reviewController.createReview)

/**
 * @swagger
 * /api/reviews:
 *   get:
 *     summary: Get list of reviews with optional filters
 *     tags: [Review]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of reviews per page
 *       - in: query
 *         name: datasetId
 *         schema:
 *           type: integer
 *         description: Filter reviews by dataset ID
 *         example: 1
 *       - in: query
 *         name: userId
 *         schema:
 *           type: integer
 *         description: Filter reviews by user ID
 *         example: 1
 *     responses:
 *       200:
 *         description: List of reviews retrieved successfully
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
 *                         example: 1
 *                       user_id:
 *                         type: integer
 *                         example: 1
 *                       dataset_id:
 *                         type: integer
 *                         example: 1
 *                       rating:
 *                         type: integer
 *                         example: 5
 *                       comment:
 *                         type: string
 *                         example: "Great dataset!"
 *                       created_at:
 *                         type: string
 *                         format: date-time
 *                       user:
 *                         type: object
 *                       dataset:
 *                         type: object
 *                 message:
 *                   type: string
 *                   example: "Lay danh sach review thanh cong"
 *                 meta:
 *                   type: object
 *                   description: Pagination metadata
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized - token required
 */
router.get('/api/reviews', authenticateToken, reviewController.getReviews)

/**
 * @swagger
 * /api/reviews/{id}:
 *   get:
 *     summary: Get review detail by ID
 *     tags: [Review]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Review ID
 *         example: 1
 *     responses:
 *       200:
 *         description: Review detail retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 1
 *                     user_id:
 *                       type: integer
 *                       example: 1
 *                     dataset_id:
 *                       type: integer
 *                       example: 1
 *                     rating:
 *                       type: integer
 *                       example: 5
 *                     comment:
 *                       type: string
 *                       example: "Great dataset!"
 *                     created_at:
 *                       type: string
 *                       format: date-time
 *                     user:
 *                       type: object
 *                     dataset:
 *                       type: object
 *                 message:
 *                   type: string
 *                   example: "Lay chi tiet review thanh cong"
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized - token required
 *       404:
 *         description: Review not found
 */
router.get('/api/reviews/:id', authenticateToken, reviewController.getReviewById)

/**
 * @swagger
 * /api/reviews/{id}:
 *   put:
 *     summary: Update a review
 *     tags: [Review]
 *     security:
 *       - bearerAuth: []
 *     description: Update a review. Only the review owner can update their review.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Review ID
 *         example: 1
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               rating:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 5
 *                 description: Updated rating from 1 to 5 (optional)
 *                 example: 4
 *               comment:
 *                 type: string
 *                 description: Updated review comment (optional)
 *                 example: "Updated comment about the dataset"
 *     responses:
 *       200:
 *         description: Review updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   description: Updated review information
 *                 message:
 *                   type: string
 *                   example: "Cap nhat review thanh cong"
 *       400:
 *         description: Bad request - validation error
 *       401:
 *         description: Unauthorized - token required
 *       403:
 *         description: Forbidden - user can only update their own reviews
 *       404:
 *         description: Review not found
 */
router.put('/api/reviews/:id', authenticateToken, reviewController.updateReview)

/**
 * @swagger
 * /api/reviews/{id}:
 *   delete:
 *     summary: Delete a review
 *     tags: [Review]
 *     security:
 *       - bearerAuth: []
 *     description: Delete a review. Only the review owner can delete their review. This will also update the dataset's average rating.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Review ID
 *         example: 1
 *     responses:
 *       200:
 *         description: Review deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: null
 *                 message:
 *                   type: string
 *                   example: "Xoa review thanh cong"
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized - token required
 *       403:
 *         description: Forbidden - user can only delete their own reviews
 *       404:
 *         description: Review not found
 */
router.delete('/api/reviews/:id', authenticateToken, reviewController.deleteReview)

export default router

