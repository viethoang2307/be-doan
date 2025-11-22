import { buildResponse, createMetadata } from '@/exceptions/api'
import { except } from '@/exceptions/index'
import { FILTER } from '@/utils/constants/Constant'
import { Request, Response } from 'express'
import { inject, injectable } from 'tsyringe'
import { BankAccountService } from '../services/bank-account.service'
import { WalletService } from '../services/wallet.service'

@injectable()
export class WalletController {
  constructor(
    @inject(WalletService) private readonly walletService: WalletService,
    @inject(BankAccountService) private readonly bankAccountService: BankAccountService
  ) {}

  /**
   * Get wallet balance
   */
  public getBalance = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user

      if (!user) {
        throw new Error('User authentication required')
      }

      const balance = await this.walletService.getWalletBalance(user.id)

      buildResponse(res, {
        data: balance,
        message: 'Wallet balance retrieved successfully'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to get wallet balance'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Request withdrawal
   */
  public requestWithdrawal = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user
      const { amount, bankName, bankCode, accountNumber, accountHolder, note } = req.body

      if (!user) {
        throw new Error('User authentication required')
      }

      if (!amount || !bankName || !bankCode || !accountNumber || !accountHolder) {
        throw new Error('All bank information fields are required')
      }

      const parsedAmount = parseFloat(amount)
      if (isNaN(parsedAmount) || parsedAmount <= 0) {
        throw new Error('Invalid amount')
      }

      const withdrawal = await this.walletService.requestWithdrawal(
        user.id,
        parsedAmount,
        {
          bankName,
          bankCode,
          accountNumber,
          accountHolder
        },
        note
      )

      buildResponse(res, {
        data: withdrawal,
        message: 'Withdrawal request submitted successfully'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to request withdrawal'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Get withdrawal history
   */
  public getWithdrawalHistory = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user

      if (!user) {
        throw new Error('User authentication required')
      }

      const page = parseInt(req.query.page as string) || FILTER.FILTER.PAGE
      const limit = parseInt(req.query.limit as string) || FILTER.FILTER.LIMIT

      const { withdrawals, total } = await this.walletService.getWithdrawalHistory(user.id, page, limit)

      buildResponse(res, {
        data: withdrawals,
        message: 'Withdrawal history retrieved successfully',
        meta: createMetadata({
          totalItems: total,
          itemCount: withdrawals.length,
          itemsPerPage: limit,
          currentPage: page
        })
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to get withdrawal history'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Get withdrawal config and supported banks
   */
  public getWithdrawalConfig = async (req: Request, res: Response) => {
    try {
      const { WITHDRAWAL_CONFIG } = await import('../config/withdrawal.config')

      buildResponse(res, {
        data: {
          minAmount: WITHDRAWAL_CONFIG.MIN_AMOUNT,
          maxAmount: WITHDRAWAL_CONFIG.MAX_AMOUNT,
          dailyLimit: WITHDRAWAL_CONFIG.DAILY_LIMIT,
          feePercentage: WITHDRAWAL_CONFIG.FEE_PERCENTAGE,
          feeFixed: WITHDRAWAL_CONFIG.FEE_FIXED,
          processingTime: WITHDRAWAL_CONFIG.PROCESSING_TIME,
          supportedBanks: WITHDRAWAL_CONFIG.SUPPORTED_BANKS
        },
        message: 'Withdrawal configuration retrieved successfully'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to get config'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Cancel withdrawal
   */
  public cancelWithdrawal = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user
      const { withdrawalId } = req.body

      if (!user) {
        throw new Error('User authentication required')
      }

      if (!withdrawalId) {
        throw new Error('withdrawalId is required')
      }

      const parsedWithdrawalId = parseInt(withdrawalId, 10)
      if (isNaN(parsedWithdrawalId)) {
        throw new Error('Invalid withdrawalId')
      }

      await this.walletService.cancelWithdrawal(user.id, parsedWithdrawalId)

      buildResponse(res, {
        data: { cancelled: true },
        message: 'Withdrawal cancelled successfully'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to cancel withdrawal'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Handle PayOS payout callback
   */
  public handlePayoutCallback = async (req: Request, res: Response) => {
    try {
      const callbackData = req.body

      console.log('[Payout Callback] Received:', {
        id: callbackData.id,
        status: callbackData.status,
        timestamp: new Date().toISOString()
      })

      // Validate required fields
      if (!callbackData.id || typeof callbackData.id !== 'string') {
        console.warn('[Payout Callback] Invalid callback data: missing or invalid id')
        return res.status(400).json({
          success: false,
          message: 'Invalid callback data: id is required and must be a string'
        })
      }

      if (!callbackData.status || typeof callbackData.status !== 'string') {
        console.warn('[Payout Callback] Invalid callback data: missing or invalid status')
        return res.status(400).json({
          success: false,
          message: 'Invalid callback data: status is required and must be a string'
        })
      }

      // Validate status values
      const validStatuses = ['SUCCESS', 'FAILED', 'PROCESSING']
      if (!validStatuses.includes(callbackData.status)) {
        console.warn('[Payout Callback] Invalid status value:', callbackData.status)
        return res.status(400).json({
          success: false,
          message: `Invalid status value. Must be one of: ${validStatuses.join(', ')}`
        })
      }

      // Import and resolve PayoutService
      const { PayoutService } = await import('../services/payout.service')
      const { container } = await import('tsyringe')
      const payoutService = container.resolve(PayoutService)

      // Process callback
      await payoutService.handlePayoutCallback({
        id: callbackData.id,
        status: callbackData.status,
        failureReason: callbackData.failureReason || undefined
      })

      console.log('[Payout Callback] Processed successfully:', {
        id: callbackData.id,
        status: callbackData.status
      })

      return res.status(200).json({
        success: true,
        message: 'Callback processed successfully'
      })
    } catch (error) {
      console.error('[Payout Callback] Error:', {
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined
      })
      return res.status(500).json({
        success: false,
        message: 'Internal server error'
      })
    }
  }

  /**
   * Get all bank accounts
   */
  public getBankAccounts = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user

      if (!user) {
        throw new Error('User authentication required')
      }

      const accounts = await this.bankAccountService.getBankAccounts(user.id)

      buildResponse(res, {
        data: accounts,
        message: 'Bank accounts retrieved successfully'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to get bank accounts'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Add new bank account
   */
  public addBankAccount = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user
      const { bankName, bankCode, accountNumber, accountHolder, isDefault } = req.body

      if (!user) {
        throw new Error('User authentication required')
      }

      if (!bankName || !bankCode || !accountNumber || !accountHolder) {
        throw new Error('All bank account fields are required')
      }

      const account = await this.bankAccountService.addBankAccount(user.id, {
        bankName,
        bankCode,
        accountNumber,
        accountHolder,
        isDefault
      })

      buildResponse(res, {
        data: account,
        message: 'Bank account added successfully'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to add bank account'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Update bank account
   */
  public updateBankAccount = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user
      const { accountId } = req.params
      const { bankName, accountHolder, isDefault } = req.body

      if (!user) {
        throw new Error('User authentication required')
      }

      if (!accountId) {
        throw new Error('Account ID is required')
      }

      const parsedAccountId = parseInt(accountId, 10)
      if (isNaN(parsedAccountId)) {
        throw new Error('Invalid account ID')
      }

      const account = await this.bankAccountService.updateBankAccount(user.id, parsedAccountId, {
        bankName,
        accountHolder,
        isDefault
      })

      buildResponse(res, {
        data: account,
        message: 'Bank account updated successfully'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update bank account'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Delete bank account
   */
  public deleteBankAccount = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user
      const { accountId } = req.params

      if (!user) {
        throw new Error('User authentication required')
      }

      if (!accountId) {
        throw new Error('Account ID is required')
      }

      const parsedAccountId = parseInt(accountId, 10)
      if (isNaN(parsedAccountId)) {
        throw new Error('Invalid account ID')
      }

      await this.bankAccountService.deleteBankAccount(user.id, parsedAccountId)

      buildResponse(res, {
        data: { deleted: true },
        message: 'Bank account deleted successfully'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to delete bank account'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Set default bank account
   */
  public setDefaultBankAccount = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user
      const { accountId } = req.params

      if (!user) {
        throw new Error('User authentication required')
      }

      if (!accountId) {
        throw new Error('Account ID is required')
      }

      const parsedAccountId = parseInt(accountId, 10)
      if (isNaN(parsedAccountId)) {
        throw new Error('Invalid account ID')
      }

      const account = await this.bankAccountService.setDefaultBankAccount(user.id, parsedAccountId)

      buildResponse(res, {
        data: account,
        message: 'Default bank account set successfully'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to set default bank account'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }

  /**
   * Create wallet for user
   */
  public createWallet = async (req: Request, res: Response) => {
    try {
      const user = (req as any).user

      if (!user) {
        throw new Error('User authentication required')
      }

      const wallet = await this.walletService.getOrCreateWallet(user.id)

      buildResponse(res, {
        data: {
          id: wallet.id,
          balance: Number(wallet.balance),
          availableBalance: Number(wallet.available_balance),
          pendingBalance: Number(wallet.pending_balance),
          createdAt: wallet.created_at
        },
        message: 'Wallet created successfully'
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to create wallet'
      new except.BadRequestException(res, { message: errorMessage }).sendResponse()
    }
  }
}
