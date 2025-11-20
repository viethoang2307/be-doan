import { authenticateToken } from '@/middleware/auth.middleware'
import { OrderController } from '@/module/order/controllers/order.controller'
import express from 'express'
import { container } from 'tsyringe'

const router = express.Router()

const orderController = container.resolve(OrderController)

/**
 * @swagger
 * /api/orders:
 *   post:
 *     summary: Create a new order for a dataset
 *     tags: [Order]
 *     security:
 *       - bearerAuth: []
 *     description: Create an order to purchase a dataset. The order will be created with status PENDING. Amount is automatically set from dataset price.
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
 *                 type: integer
 *                 description: ID of the dataset to purchase
 *                 example: 1
 *               paymentMethod:
 *                 type: string
 *                 description: Payment method (optional)
 *                 example: "Bank Transfer"
 *               transferNote:
 *                 type: string
 *                 description: Transfer note (optional)
 *                 example: "Payment for dataset"
 *               qrContent:
 *                 type: string
 *                 description: QR code content (optional)
 *                 example: "QR_CODE_CONTENT"
 *     responses:
 *       200:
 *         description: Order created successfully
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
 *                     buyer_id:
 *                       type: integer
 *                       example: 1
 *                     seller_id:
 *                       type: integer
 *                       example: 2
 *                     dataset_id:
 *                       type: integer
 *                       example: 1
 *                     amount:
 *                       type: number
 *                       example: 99.99
 *                     status:
 *                       type: string
 *                       example: "PENDING"
 *                     payment_method:
 *                       type: string
 *                       example: "Bank Transfer"
 *                     transfer_note:
 *                       type: string
 *                       example: "Payment for dataset"
 *                     qr_content:
 *                       type: string
 *                       example: "QR_CODE_CONTENT"
 *                     created_at:
 *                       type: string
 *                       format: date-time
 *                     buyer:
 *                       type: object
 *                       description: Buyer user information
 *                     seller:
 *                       type: object
 *                       description: Seller user information
 *                     dataset:
 *                       type: object
 *                       description: Dataset information
 *                 message:
 *                   type: string
 *                   example: "Tao order thanh cong"
 *       400:
 *         description: Bad request - validation error
 *       401:
 *         description: Unauthorized - token required
 */
router.post('/api/orders', authenticateToken, orderController.createOrder)

/**
 * @swagger
 * /api/orders:
 *   get:
 *     summary: Get list of orders with optional filters
 *     tags: [Order]
 *     security:
 *       - bearerAuth: []
 *     description: Get list of orders. If authenticated, only returns orders where user is buyer or seller.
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
 *         description: Number of orders per page
 *       - in: query
 *         name: buyerId
 *         schema:
 *           type: integer
 *         description: Filter orders by buyer ID
 *         example: 1
 *       - in: query
 *         name: sellerId
 *         schema:
 *           type: integer
 *         description: Filter orders by seller ID
 *         example: 2
 *       - in: query
 *         name: datasetId
 *         schema:
 *           type: integer
 *         description: Filter orders by dataset ID
 *         example: 1
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [PENDING, PAID, FAILED]
 *         description: Filter orders by status
 *         example: "PAID"
 *     responses:
 *       200:
 *         description: List of orders retrieved successfully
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
 *                       buyer_id:
 *                         type: integer
 *                         example: 1
 *                       seller_id:
 *                         type: integer
 *                         example: 2
 *                       dataset_id:
 *                         type: integer
 *                         example: 1
 *                       amount:
 *                         type: number
 *                         example: 99.99
 *                       status:
 *                         type: string
 *                         example: "PAID"
 *                       created_at:
 *                         type: string
 *                         format: date-time
 *                       buyer:
 *                         type: object
 *                       seller:
 *                         type: object
 *                       dataset:
 *                         type: object
 *                 message:
 *                   type: string
 *                   example: "Lay danh sach order thanh cong"
 *                 meta:
 *                   type: object
 *                   description: Pagination metadata
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized - token required
 */
router.get('/api/orders', authenticateToken, orderController.getOrders)

/**
 * @swagger
 * /api/orders/{id}:
 *   get:
 *     summary: Get order detail by ID
 *     tags: [Order]
 *     security:
 *       - bearerAuth: []
 *     description: Get order detail. Only buyer or seller can view the order.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Order ID
 *         example: 1
 *     responses:
 *       200:
 *         description: Order detail retrieved successfully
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
 *                     buyer_id:
 *                       type: integer
 *                       example: 1
 *                     seller_id:
 *                       type: integer
 *                       example: 2
 *                     dataset_id:
 *                       type: integer
 *                       example: 1
 *                     amount:
 *                       type: number
 *                       example: 99.99
 *                     status:
 *                       type: string
 *                       example: "PAID"
 *                     payment_method:
 *                       type: string
 *                       example: "Bank Transfer"
 *                     transfer_note:
 *                       type: string
 *                       example: "Payment for dataset"
 *                     qr_content:
 *                       type: string
 *                       example: "QR_CODE_CONTENT"
 *                     payment_time:
 *                       type: string
 *                       format: date-time
 *                     created_at:
 *                       type: string
 *                       format: date-time
 *                     buyer:
 *                       type: object
 *                     seller:
 *                       type: object
 *                     dataset:
 *                       type: object
 *                     payment_logs:
 *                       type: array
 *                       items:
 *                         type: object
 *                 message:
 *                   type: string
 *                   example: "Lay chi tiet order thanh cong"
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized - token required
 *       403:
 *         description: Forbidden - user does not have permission to view this order
 *       404:
 *         description: Order not found
 */
router.get('/api/orders/:id', authenticateToken, orderController.getOrderById)

/**
 * @swagger
 * /api/orders/{id}:
 *   put:
 *     summary: Update an order
 *     tags: [Order]
 *     security:
 *       - bearerAuth: []
 *     description: Update an order. Only buyer or seller can update their orders.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Order ID
 *         example: 1
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [PENDING, PAID, FAILED]
 *                 description: Updated order status (optional)
 *                 example: "PAID"
 *               paymentMethod:
 *                 type: string
 *                 description: Updated payment method (optional)
 *                 example: "Bank Transfer"
 *               transferNote:
 *                 type: string
 *                 description: Updated transfer note (optional)
 *                 example: "Payment completed"
 *               qrContent:
 *                 type: string
 *                 description: Updated QR code content (optional)
 *                 example: "QR_CODE_CONTENT"
 *               paymentTime:
 *                 type: string
 *                 format: date-time
 *                 description: Payment time (optional)
 *                 example: "2024-01-01T00:00:00Z"
 *     responses:
 *       200:
 *         description: Order updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   description: Updated order information
 *                 message:
 *                   type: string
 *                   example: "Cap nhat order thanh cong"
 *       400:
 *         description: Bad request - validation error
 *       401:
 *         description: Unauthorized - token required
 *       403:
 *         description: Forbidden - user can only update their own orders
 *       404:
 *         description: Order not found
 */
router.put('/api/orders/:id', authenticateToken, orderController.updateOrder)

export default router

