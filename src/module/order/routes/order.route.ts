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
 *     summary: Create a new order for a dataset with PayOS payment
 *     tags: [Order]
 *     security:
 *       - bearerAuth: []
 *     description: Create an order to purchase a dataset. Returns PayOS payment link and QR code for payment.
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
 *     responses:
 *       200:
 *         description: Order created successfully with PayOS payment link
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   properties:
 *                     orderId:
 *                       type: integer
 *                       example: 123
 *                     orderCode:
 *                       type: string
 *                       example: "20231121103045"
 *                     amount:
 *                       type: number
 *                       example: 100000
 *                     paymentLink:
 *                       type: string
 *                       example: "https://pay.payos.vn/web/abc123"
 *                     qrContent:
 *                       type: string
 *                       example: "00020101021238..."
 *                     status:
 *                       type: string
 *                       example: "PENDING_PAYMENT"
 *                     datasetId:
 *                       type: integer
 *                       example: 1
 *                     createdAt:
 *                       type: string
 *                       format: date-time
 *                 message:
 *                   type: string
 *                   example: "Order created successfully. Please complete payment using the provided link."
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
 * /api/orders/update:
 *   put:
 *     summary: Update order status
 *     tags: [Order]
 *     security:
 *       - bearerAuth: []
 *     description: Update order status. Only buyer or seller can update their orders. Use this to cancel orders.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - orderId
 *               - status
 *             properties:
 *               orderId:
 *                 type: integer
 *                 description: Order ID to update
 *                 example: 123
 *               status:
 *                 type: string
 *                 enum: [PENDING_PAYMENT, PAID, FAILED, CANCELLED]
 *                 description: New order status
 *                 example: "CANCELLED"
 *     responses:
 *       200:
 *         description: Order status updated successfully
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
router.put('/api/orders/update', authenticateToken, orderController.updateOrder)

/**
 * @swagger
 * /api/orders/cancel:
 *   post:
 *     summary: Cancel order and PayOS payment link
 *     tags: [Order]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Cancel an order and its PayOS payment link. Only buyer or seller can cancel.
 *
 *       **Important notes:**
 *       - Cannot cancel orders that are already PAID
 *       - Cannot cancel orders that are already CANCELLED
 *       - The API will first check current payment status on PayOS before cancelling
 *       - If payment was already completed on PayOS, the order will be updated to PAID and cancellation will fail
 *       - PayOS cancellation must succeed before local order status is updated
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - orderId
 *             properties:
 *               orderId:
 *                 type: integer
 *                 description: Order ID to cancel
 *                 example: 123
 *               cancellationReason:
 *                 type: string
 *                 description: Reason for cancellation (optional)
 *                 example: "Changed my mind"
 *     responses:
 *       200:
 *         description: Order cancelled successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   properties:
 *                     orderId:
 *                       type: integer
 *                       description: ID of the cancelled order
 *                       example: 123
 *                     status:
 *                       type: string
 *                       description: New order status
 *                       example: "CANCELLED"
 *                     cancelled:
 *                       type: boolean
 *                       description: Whether the order was cancelled locally
 *                       example: true
 *                     payosCancelled:
 *                       type: boolean
 *                       description: Whether the PayOS payment link was cancelled successfully
 *                       example: true
 *                 message:
 *                   type: string
 *                   example: "Order cancelled successfully"
 *       400:
 *         description: |
 *           Bad request. Possible errors:
 *           - "Cannot cancel a paid order" - Order status is PAID
 *           - "Order is already cancelled" - Order status is CANCELLED
 *           - "Cannot cancel - payment has already been completed on PayOS" - Payment was completed on PayOS
 *           - "Failed to cancel payment on PayOS: {reason}" - PayOS API returned error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Cannot cancel - payment has already been completed on PayOS"
 *       401:
 *         description: Unauthorized - authentication required
 *       403:
 *         description: Forbidden - user does not have permission to cancel this order
 *       404:
 *         description: Order not found
 */
router.post('/api/orders/cancel', authenticateToken, orderController.cancelOrder)

/**
 * @swagger
 * /api/orders/webhook:
 *   post:
 *     summary: PayOS webhook endpoint for payment notifications
 *     tags: [Order]
 *     description: Webhook endpoint called by PayOS when payment status changes. This endpoint does not require authentication.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               code:
 *                 type: string
 *                 example: "00"
 *               desc:
 *                 type: string
 *                 example: "Success"
 *               data:
 *                 type: object
 *                 properties:
 *                   orderCode:
 *                     type: string
 *                     example: "ORD20231121001"
 *                   amount:
 *                     type: number
 *                     example: 100000
 *                   reference:
 *                     type: string
 *                     example: "TXN123456789"
 *                   transactionDateTime:
 *                     type: string
 *                     example: "2023-11-21T10:30:00Z"
 *               signature:
 *                 type: string
 *                 example: "abc123..."
 *     parameters:
 *       - in: header
 *         name: x-payos-signature
 *         required: true
 *         schema:
 *           type: string
 *         description: PayOS webhook signature for verification
 *     responses:
 *       200:
 *         description: Webhook processed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Payment processed successfully"
 *                 orderId:
 *                   type: integer
 *                   example: 1
 *       400:
 *         description: Bad request - invalid payload or validation failed
 *       401:
 *         description: Unauthorized - invalid signature
 *       500:
 *         description: Internal server error
 */
router.post('/api/orders/webhook', orderController.handlePaymentWebhook)

/**
 * @swagger
 * /api/orders/{id}/check-payment:
 *   post:
 *     summary: Check payment status from PayOS and update order
 *     tags: [Order]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Check payment status from PayOS and sync with local order status.
 *
 *       **Handles the following PayOS statuses:**
 *       - PAID: Updates local order to PAID, credits seller wallet
 *       - CANCELLED: Updates local order to CANCELLED (when user cancels on PayOS page)
 *       - EXPIRED: Updates local order to CANCELLED (when payment link expires)
 *       - PENDING: No change, order remains PENDING_PAYMENT
 *
 *       **Use cases:**
 *       - Call after user returns from PayOS payment page
 *       - Call to sync status when user cancelled on PayOS page
 *       - Poll periodically to check for payment completion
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
 *         description: Payment status checked and synced successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   properties:
 *                     orderId:
 *                       type: integer
 *                       description: Order ID
 *                       example: 1
 *                     status:
 *                       type: string
 *                       description: Current order status after sync (PENDING_PAYMENT, PAID, or CANCELLED)
 *                       example: "PAID"
 *                     isPaid:
 *                       type: boolean
 *                       description: Whether payment was completed
 *                       example: true
 *                     paymentTime:
 *                       type: string
 *                       format: date-time
 *                       description: Time when payment was completed or cancelled
 *                 message:
 *                   type: string
 *                   example: "Payment confirmed successfully"
 *       400:
 *         description: Bad request or failed to check PayOS status
 *       401:
 *         description: Unauthorized - authentication required
 *       403:
 *         description: Forbidden - user does not have permission to check this order
 *       404:
 *         description: Order not found
 */
router.post('/api/orders/:id/check-payment', authenticateToken, orderController.checkPaymentStatus)

/**
 * @swagger
 * /api/orders/seller/by-range:
 *   get:
 *     summary: Lấy danh sách đơn hàng của người bán theo khoảng thời gian
 *     tags: [Order]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Lấy danh sách các đơn hàng mà người bán đã bán được trong khoảng thời gian.
 *       Nếu không truyền startDate và endDate, mặc định sẽ lấy đơn hàng của ngày hôm nay.
 *     parameters:
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Ngày bắt đầu (format yyyy-mm-dd). Mặc định là hôm nay.
 *         example: "2025-12-16"
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Ngày kết thúc (format yyyy-mm-dd). Mặc định là hôm nay.
 *         example: "2025-12-21"
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Số trang
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Số đơn hàng mỗi trang
 *     responses:
 *       200:
 *         description: Lấy danh sách đơn hàng thành công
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
 *                       date:
 *                         type: string
 *                         format: date-time
 *                         description: Ngày tạo đơn
 *                         example: "2025-01-15T10:30:00Z"
 *                       orderCode:
 *                         type: string
 *                         description: Mã đơn hàng
 *                         example: "ORD-001"
 *                       buyerName:
 *                         type: string
 *                         description: Tên khách hàng
 *                         example: "Nguyễn Văn A"
 *                       datasetName:
 *                         type: string
 *                         description: Tên dataset
 *                         example: "Vietnam E-commerce Dataset 2024"
 *                       amount:
 *                         type: number
 *                         description: Số tiền (VND)
 *                         example: 500000
 *                       status:
 *                         type: string
 *                         description: Trạng thái đơn hàng
 *                         enum: [PENDING_PAYMENT, PAID, FAILED, CANCELLED]
 *                         example: "PAID"
 *                 message:
 *                   type: string
 *                   example: "Lấy danh sách đơn hàng thành công"
 *                 meta:
 *                   type: object
 *                   description: Thông tin phân trang
 *       400:
 *         description: Bad request - Invalid date format
 *       401:
 *         description: Unauthorized - token required
 */
router.get('/api/orders/seller/by-range', authenticateToken, orderController.getOrdersByRange)

/**
 * @swagger
 * /api/orders/seller/total-revenue:
 *   get:
 *     summary: Lấy tổng doanh thu của người bán
 *     tags: [Order]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Lấy tổng doanh thu từ các đơn hàng đã thanh toán thành công (status = PAID).
 *       Nếu không truyền startDate và endDate, mặc định sẽ tính doanh thu của ngày hôm nay.
 *     parameters:
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Ngày bắt đầu (format yyyy-mm-dd). Mặc định là hôm nay.
 *         example: "2025-12-16"
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Ngày kết thúc (format yyyy-mm-dd). Mặc định là hôm nay.
 *         example: "2025-12-21"
 *     responses:
 *       200:
 *         description: Lấy tổng doanh thu thành công
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   properties:
 *                     totalRevenue:
 *                       type: number
 *                       description: Tổng doanh thu (VND)
 *                       example: 2000000
 *                 message:
 *                   type: string
 *                   example: "Lấy tổng doanh thu thành công"
 *       400:
 *         description: Bad request - Invalid date format
 *       401:
 *         description: Unauthorized - token required
 */
router.get('/api/orders/seller/total-revenue', authenticateToken, orderController.getTotalRevenue)

/**
 * @swagger
 * /api/orders/seller/total-orders:
 *   get:
 *     summary: Lấy tổng số đơn hàng của người bán
 *     tags: [Order]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Lấy tổng số đơn hàng và số đơn thành công (status = PAID).
 *       Nếu không truyền startDate và endDate, mặc định sẽ tính cho ngày hôm nay.
 *     parameters:
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Ngày bắt đầu (format yyyy-mm-dd). Mặc định là hôm nay.
 *         example: "2025-12-16"
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Ngày kết thúc (format yyyy-mm-dd). Mặc định là hôm nay.
 *         example: "2025-12-21"
 *     responses:
 *       200:
 *         description: Lấy tổng số đơn hàng thành công
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   properties:
 *                     totalOrders:
 *                       type: integer
 *                       description: Tổng số đơn hàng
 *                       example: 5
 *                     successfulOrders:
 *                       type: integer
 *                       description: Số đơn thành công (PAID)
 *                       example: 3
 *                 message:
 *                   type: string
 *                   example: "Lấy tổng số đơn hàng thành công"
 *       400:
 *         description: Bad request - Invalid date format
 *       401:
 *         description: Unauthorized - token required
 */
router.get('/api/orders/seller/total-orders', authenticateToken, orderController.getTotalOrders)

/**
 * @swagger
 * /api/orders/seller/customer-count:
 *   get:
 *     summary: Lấy số lượng khách hàng unique của người bán
 *     tags: [Order]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Lấy số lượng khách hàng unique (không trùng lặp) đã mua hàng từ người bán.
 *       Nếu không truyền startDate và endDate, mặc định sẽ tính cho ngày hôm nay.
 *     parameters:
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Ngày bắt đầu (format yyyy-mm-dd). Mặc định là hôm nay.
 *         example: "2025-12-16"
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Ngày kết thúc (format yyyy-mm-dd). Mặc định là hôm nay.
 *         example: "2025-12-21"
 *     responses:
 *       200:
 *         description: Lấy số lượng khách hàng thành công
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   properties:
 *                     uniqueCustomers:
 *                       type: integer
 *                       description: Số lượng khách hàng unique
 *                       example: 5
 *                 message:
 *                   type: string
 *                   example: "Lấy số lượng khách hàng thành công"
 *       400:
 *         description: Bad request - Invalid date format
 *       401:
 *         description: Unauthorized - token required
 */
router.get('/api/orders/seller/customer-count', authenticateToken, orderController.getUniqueCustomerCount)

/**
 * @swagger
 * /api/orders/buyer/total-spending:
 *   get:
 *     summary: Lấy tổng chi tiêu của người mua
 *     tags: [Order]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Lấy tổng chi tiêu từ các đơn hàng đã thanh toán thành công (status = PAID).
 *       Nếu không truyền startDate và endDate, mặc định sẽ tính chi tiêu của ngày hôm nay.
 *     parameters:
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Ngày bắt đầu (format yyyy-mm-dd). Mặc định là hôm nay.
 *         example: "2025-12-16"
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Ngày kết thúc (format yyyy-mm-dd). Mặc định là hôm nay.
 *         example: "2025-12-21"
 *     responses:
 *       200:
 *         description: Lấy tổng chi tiêu thành công
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   properties:
 *                     totalSpending:
 *                       type: number
 *                       description: Tổng chi tiêu (VND)
 *                       example: 1500000
 *                 message:
 *                   type: string
 *                   example: "Lấy tổng chi tiêu thành công"
 *       400:
 *         description: Bad request - Invalid date format
 *       401:
 *         description: Unauthorized - token required
 */
router.get('/api/orders/buyer/total-spending', authenticateToken, orderController.getTotalSpending)

/**
 * @swagger
 * /api/orders/buyer/successful-count:
 *   get:
 *     summary: Lấy số lượng đơn hàng đã mua thành công
 *     tags: [Order]
 *     security:
 *       - bearerAuth: []
 *     description: |
 *       Lấy số lượng đơn hàng đã thanh toán thành công (status = PAID) của người mua.
 *       Nếu không truyền startDate và endDate, mặc định sẽ tính cho ngày hôm nay.
 *     parameters:
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Ngày bắt đầu (format yyyy-mm-dd). Mặc định là hôm nay.
 *         example: "2025-12-16"
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Ngày kết thúc (format yyyy-mm-dd). Mặc định là hôm nay.
 *         example: "2025-12-21"
 *     responses:
 *       200:
 *         description: Lấy số lượng đơn hàng thành công
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   properties:
 *                     successfulOrdersCount:
 *                       type: integer
 *                       description: Số lượng đơn hàng đã mua thành công
 *                       example: 5
 *                 message:
 *                   type: string
 *                   example: "Lấy số lượng đơn hàng thành công"
 *       400:
 *         description: Bad request - Invalid date format
 *       401:
 *         description: Unauthorized - token required
 */
router.get('/api/orders/buyer/successful-count', authenticateToken, orderController.getBuyerSuccessfulOrdersCount)

export default router
