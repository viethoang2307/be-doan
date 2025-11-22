import { authenticateToken } from '@/middleware/auth.middleware'
import express from 'express'
import { container } from 'tsyringe'
import { WalletController } from '../controllers/wallet.controller'

const router = express.Router()
const walletController = container.resolve(WalletController)

/**
 * @swagger
 * /api/wallet/balance:
 *   get:
 *     summary: Get wallet balance
 *     tags: [Wallet]
 *     security:
 *       - bearerAuth: []
 *     description: Get current wallet balance including available and pending amounts
 *     responses:
 *       200:
 *         description: Wallet balance retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   properties:
 *                     balance:
 *                       type: number
 *                       example: 1000000
 *                     availableBalance:
 *                       type: number
 *                       example: 800000
 *                     pendingBalance:
 *                       type: number
 *                       example: 200000
 *                 message:
 *                   type: string
 *                   example: "Wallet balance retrieved successfully"
 *       401:
 *         description: Unauthorized
 */
router.get('/api/wallet/balance', authenticateToken, walletController.getBalance)

/**
 * @swagger
 * /api/wallet/config:
 *   get:
 *     summary: Get withdrawal configuration
 *     tags: [Wallet]
 *     description: Get withdrawal limits, fees, and supported banks (no authentication required)
 *     responses:
 *       200:
 *         description: Configuration retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   properties:
 *                     minAmount:
 *                       type: number
 *                       example: 50000
 *                     maxAmount:
 *                       type: number
 *                       example: 50000000
 *                     dailyLimit:
 *                       type: number
 *                       example: 100000000
 *                     feePercentage:
 *                       type: number
 *                       example: 0
 *                     feeFixed:
 *                       type: number
 *                       example: 0
 *                     processingTime:
 *                       type: string
 *                       example: "1-3 ngày làm việc"
 *                     supportedBanks:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           code:
 *                             type: string
 *                           name:
 *                             type: string
 */
router.get('/api/wallet/config', walletController.getWithdrawalConfig)

/**
 * @swagger
 * /api/wallet/withdraw:
 *   post:
 *     summary: Request withdrawal
 *     tags: [Wallet]
 *     security:
 *       - bearerAuth: []
 *     description: Request to withdraw money from wallet to bank account
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - amount
 *               - bankName
 *               - bankCode
 *               - accountNumber
 *               - accountHolder
 *             properties:
 *               amount:
 *                 type: number
 *                 description: Amount to withdraw
 *                 example: 500000
 *               bankName:
 *                 type: string
 *                 description: Bank name
 *                 example: "Vietcombank"
 *               bankCode:
 *                 type: string
 *                 description: Bank code
 *                 example: "VCB"
 *               accountNumber:
 *                 type: string
 *                 description: Bank account number
 *                 example: "1234567890"
 *               accountHolder:
 *                 type: string
 *                 description: Account holder name
 *                 example: "NGUYEN VAN A"
 *               note:
 *                 type: string
 *                 description: Optional note
 *                 example: "Withdrawal for personal use"
 *     responses:
 *       200:
 *         description: Withdrawal request submitted successfully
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
 *                     amount:
 *                       type: number
 *                       example: 500000
 *                     status:
 *                       type: string
 *                       example: "PENDING"
 *                 message:
 *                   type: string
 *                   example: "Withdrawal request submitted successfully"
 *       400:
 *         description: Bad request - insufficient balance or invalid data
 *       401:
 *         description: Unauthorized
 */
router.post('/api/wallet/withdraw', authenticateToken, walletController.requestWithdrawal)

/**
 * @swagger
 * /api/wallet/withdrawals:
 *   get:
 *     summary: Get withdrawal history
 *     tags: [Wallet]
 *     security:
 *       - bearerAuth: []
 *     description: Get list of withdrawal requests with pagination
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
 *         description: Items per page
 *     responses:
 *       200:
 *         description: Withdrawal history retrieved successfully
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
 *                       amount:
 *                         type: number
 *                       status:
 *                         type: string
 *                       bankName:
 *                         type: string
 *                       accountNumber:
 *                         type: string
 *                       createdAt:
 *                         type: string
 *                         format: date-time
 *                 message:
 *                   type: string
 *                 meta:
 *                   type: object
 *       401:
 *         description: Unauthorized
 */
router.get('/api/wallet/withdrawals', authenticateToken, walletController.getWithdrawalHistory)

/**
 * @swagger
 * /api/wallet/withdraw/cancel:
 *   post:
 *     summary: Cancel withdrawal request
 *     tags: [Wallet]
 *     security:
 *       - bearerAuth: []
 *     description: Cancel a pending withdrawal request
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - withdrawalId
 *             properties:
 *               withdrawalId:
 *                 type: integer
 *                 description: Withdrawal ID to cancel
 *                 example: 1
 *     responses:
 *       200:
 *         description: Withdrawal cancelled successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   properties:
 *                     cancelled:
 *                       type: boolean
 *                       example: true
 *                 message:
 *                   type: string
 *                   example: "Withdrawal cancelled successfully"
 *       400:
 *         description: Bad request - can only cancel pending withdrawals
 *       401:
 *         description: Unauthorized
 */
router.post('/api/wallet/withdraw/cancel', authenticateToken, walletController.cancelWithdrawal)

/**
 * @swagger
 * /api/wallet/payout/callback:
 *   post:
 *     summary: PayOS payout callback endpoint
 *     tags: [Wallet]
 *     description: Webhook endpoint called by PayOS when payout status changes. No authentication required.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               id:
 *                 type: string
 *                 example: "PAYOUT123"
 *               status:
 *                 type: string
 *                 example: "SUCCESS"
 *               failureReason:
 *                 type: string
 *                 example: "Invalid account"
 *     responses:
 *       200:
 *         description: Callback processed successfully
 *       400:
 *         description: Invalid callback data
 *       500:
 *         description: Internal server error
 */
router.post('/api/wallet/payout/callback', walletController.handlePayoutCallback)

/**
 * @swagger
 * /api/wallet/create:
 *   post:
 *     summary: Create wallet for user
 *     tags: [Wallet]
 *     security:
 *       - bearerAuth: []
 *     description: Create a new wallet for the authenticated user (auto-created if not exists)
 *     responses:
 *       200:
 *         description: Wallet created successfully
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
 *                     balance:
 *                       type: number
 *                       example: 0
 *                     availableBalance:
 *                       type: number
 *                       example: 0
 *                     pendingBalance:
 *                       type: number
 *                       example: 0
 *                     createdAt:
 *                       type: string
 *                       format: date-time
 *                 message:
 *                   type: string
 *                   example: "Wallet created successfully"
 *       401:
 *         description: Unauthorized
 */
router.post('/api/wallet/create', authenticateToken, walletController.createWallet)

/**
 * @swagger
 * /api/wallet/bank-accounts:
 *   get:
 *     summary: Get all bank accounts
 *     tags: [Wallet]
 *     security:
 *       - bearerAuth: []
 *     description: Get list of saved bank accounts for the user
 *     responses:
 *       200:
 *         description: Bank accounts retrieved successfully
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
 *                       bankName:
 *                         type: string
 *                       bankCode:
 *                         type: string
 *                       accountNumber:
 *                         type: string
 *                       accountHolder:
 *                         type: string
 *                       isDefault:
 *                         type: boolean
 *                       createdAt:
 *                         type: string
 *                         format: date-time
 *       401:
 *         description: Unauthorized
 */
router.get('/api/wallet/bank-accounts', authenticateToken, walletController.getBankAccounts)

/**
 * @swagger
 * /api/wallet/bank-accounts:
 *   post:
 *     summary: Add new bank account
 *     tags: [Wallet]
 *     security:
 *       - bearerAuth: []
 *     description: Add a new bank account for the user
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - bankName
 *               - bankCode
 *               - accountNumber
 *               - accountHolder
 *             properties:
 *               bankName:
 *                 type: string
 *                 example: "Vietcombank"
 *               bankCode:
 *                 type: string
 *                 example: "VCB"
 *               accountNumber:
 *                 type: string
 *                 example: "1234567890"
 *               accountHolder:
 *                 type: string
 *                 example: "NGUYEN VAN A"
 *               isDefault:
 *                 type: boolean
 *                 example: true
 *     responses:
 *       200:
 *         description: Bank account added successfully
 *       400:
 *         description: Invalid data or account already exists
 *       401:
 *         description: Unauthorized
 */
router.post('/api/wallet/bank-accounts', authenticateToken, walletController.addBankAccount)

/**
 * @swagger
 * /api/wallet/bank-accounts/{accountId}:
 *   put:
 *     summary: Update bank account
 *     tags: [Wallet]
 *     security:
 *       - bearerAuth: []
 *     description: Update bank account information
 *     parameters:
 *       - in: path
 *         name: accountId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Bank account ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               bankName:
 *                 type: string
 *                 example: "Vietcombank"
 *               accountHolder:
 *                 type: string
 *                 example: "NGUYEN VAN A"
 *               isDefault:
 *                 type: boolean
 *                 example: true
 *     responses:
 *       200:
 *         description: Bank account updated successfully
 *       400:
 *         description: Invalid data
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Bank account not found
 */
router.put('/api/wallet/bank-accounts/:accountId', authenticateToken, walletController.updateBankAccount)

/**
 * @swagger
 * /api/wallet/bank-accounts/{accountId}:
 *   delete:
 *     summary: Delete bank account
 *     tags: [Wallet]
 *     security:
 *       - bearerAuth: []
 *     description: Delete a saved bank account
 *     parameters:
 *       - in: path
 *         name: accountId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Bank account ID
 *     responses:
 *       200:
 *         description: Bank account deleted successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Bank account not found
 */
router.delete('/api/wallet/bank-accounts/:accountId', authenticateToken, walletController.deleteBankAccount)

/**
 * @swagger
 * /api/wallet/bank-accounts/{accountId}/set-default:
 *   post:
 *     summary: Set default bank account
 *     tags: [Wallet]
 *     security:
 *       - bearerAuth: []
 *     description: Set a bank account as default
 *     parameters:
 *       - in: path
 *         name: accountId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Bank account ID
 *     responses:
 *       200:
 *         description: Default bank account set successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Bank account not found
 */
router.post(
  '/api/wallet/bank-accounts/:accountId/set-default',
  authenticateToken,
  walletController.setDefaultBankAccount
)

export default router
