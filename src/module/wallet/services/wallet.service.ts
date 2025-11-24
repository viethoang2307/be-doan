import { WalletEntity } from '@/models/entity/wallet.entity'
import { WithdrawalEntity } from '@/models/entity/withdrawal.entity'
import { AppDataSource } from '@/repository/data-source'
import { walletRepository } from '@/repository/walletRepo/wallet.repository'
import { withdrawalRepository } from '@/repository/withdrawalRepo/withdrawal.repository'
import { inject, injectable } from 'tsyringe'
import { PayoutService } from './payout.service'

@injectable()
export class WalletService {
  constructor(@inject(PayoutService) private payoutService: PayoutService) {}
  /**
   * Get or create wallet for user
   */
  public async getOrCreateWallet(userId: number): Promise<WalletEntity> {
    let wallet = await walletRepository.findOne({
      where: { user_id: userId }
    })

    if (!wallet) {
      wallet = walletRepository.create({
        user_id: userId,
        balance: 0,
        available_balance: 0,
        pending_balance: 0
      })
      await walletRepository.save(wallet)
    }

    return wallet
  }

  /**
   * Get wallet balance
   */
  public async getWalletBalance(userId: number): Promise<{
    balance: number
    availableBalance: number
    pendingBalance: number
  }> {
    const wallet = await this.getOrCreateWallet(userId)

    return {
      balance: Number(wallet.balance),
      availableBalance: Number(wallet.available_balance),
      pendingBalance: Number(wallet.pending_balance)
    }
  }

  /**
   * Add money to wallet (when order is paid)
   */
  public async creditWallet(userId: number, amount: number, orderId: number): Promise<void> {
    const wallet = await this.getOrCreateWallet(userId)

    const queryRunner = AppDataSource.createQueryRunner()
    await queryRunner.connect()
    await queryRunner.startTransaction()

    try {
      // Update wallet balance
      wallet.balance = Number(wallet.balance) + amount
      wallet.available_balance = Number(wallet.available_balance) + amount

      await queryRunner.manager.save(WalletEntity, wallet)

      await queryRunner.commitTransaction()

      console.log('[Wallet] Credited wallet:', {
        userId,
        amount,
        orderId,
        newBalance: wallet.balance
      })
    } catch (error) {
      await queryRunner.rollbackTransaction()
      console.error('[Wallet] Error crediting wallet:', error)
      throw new Error('Failed to credit wallet')
    } finally {
      await queryRunner.release()
    }
  }

  /**
   * Request withdrawal
   */
  public async requestWithdrawal(
    userId: number,
    amount: number,
    bankInfo: {
      bankName: string
      bankCode: string
      accountNumber: string
      accountHolder: string
    },
    note?: string
  ): Promise<WithdrawalEntity> {
    // Import config
    const { WITHDRAWAL_CONFIG, isValidBankCode, calculateWithdrawalFee } = await import('../config/withdrawal.config')

    // 1. Get wallet (auto-create if not exists)
    const wallet = await this.getOrCreateWallet(userId)

    // 2. Validate amount - must be positive
    if (amount <= 0) {
      throw new Error('Số tiền rút phải lớn hơn 0')
    }

    // 3. Validate minimum amount
    if (amount < WITHDRAWAL_CONFIG.MIN_AMOUNT) {
      throw new Error(`Số tiền rút tối thiểu là ${WITHDRAWAL_CONFIG.MIN_AMOUNT.toLocaleString()} VND`)
    }

    // 4. Validate maximum amount per transaction
    if (amount > WITHDRAWAL_CONFIG.MAX_AMOUNT) {
      throw new Error(`Số tiền rút tối đa mỗi lần là ${WITHDRAWAL_CONFIG.MAX_AMOUNT.toLocaleString()} VND`)
    }

    // 5. Check available balance
    const availableBalance = Number(wallet.available_balance)
    if (amount > availableBalance) {
      throw new Error(`Số dư không đủ. Số dư khả dụng: ${availableBalance.toLocaleString()} VND`)
    }

    // 6. Check daily withdrawal limit
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const todayWithdrawals = await withdrawalRepository
      .createQueryBuilder('withdrawal')
      .where('withdrawal.user_id = :userId', { userId })
      .andWhere('withdrawal.created_at >= :today', { today })
      .andWhere('withdrawal.status IN (:...statuses)', {
        statuses: ['PENDING', 'PROCESSING', 'SUCCESS']
      })
      .getMany()

    const todayTotal = todayWithdrawals.reduce((sum, w) => sum + Number(w.amount), 0)

    if (todayTotal + amount > WITHDRAWAL_CONFIG.DAILY_LIMIT) {
      throw new Error(
        `Vượt quá hạn mức rút tiền trong ngày. Hạn mức: ${WITHDRAWAL_CONFIG.DAILY_LIMIT.toLocaleString()} VND, Đã rút: ${todayTotal.toLocaleString()} VND`
      )
    }

    // 7. Validate bank code
    if (!isValidBankCode(bankInfo.bankCode)) {
      throw new Error('Mã ngân hàng không hợp lệ')
    }

    // 8. Validate bank account number
    if (!bankInfo.accountNumber || bankInfo.accountNumber.length < 6) {
      throw new Error('Số tài khoản ngân hàng không hợp lệ')
    }

    // 9. Validate account holder name
    if (!bankInfo.accountHolder || bankInfo.accountHolder.trim().length < 3) {
      throw new Error('Tên chủ tài khoản không hợp lệ')
    }

    const queryRunner = AppDataSource.createQueryRunner()
    await queryRunner.connect()
    await queryRunner.startTransaction()

    try {
      // Deduct from available balance
      wallet.available_balance = Number(wallet.available_balance) - amount
      wallet.pending_balance = Number(wallet.pending_balance) + amount

      await queryRunner.manager.save(WalletEntity, wallet)

      // Create withdrawal request
      const withdrawal = queryRunner.manager.create(WithdrawalEntity, {
        user_id: userId,
        amount,
        bank_name: bankInfo.bankName,
        bank_code: bankInfo.bankCode,
        account_number: bankInfo.accountNumber,
        account_holder: bankInfo.accountHolder,
        status: 'PENDING',
        note: note || ''
      })

      await queryRunner.manager.save(WithdrawalEntity, withdrawal)

      await queryRunner.commitTransaction()

      console.log('[Wallet] Withdrawal requested:', {
        userId,
        amount,
        withdrawalId: withdrawal.id,
        bankCode: bankInfo.bankCode,
        status: 'PENDING',
        autoPayoutEnabled: WITHDRAWAL_CONFIG.AUTO_PAYOUT_ENABLED
      })

      // Automatically process payout via PayOS (if enabled)
      // Run in background - don't wait for result
      // Using setImmediate ensures transaction is fully committed before payout processing
      if (WITHDRAWAL_CONFIG.AUTO_PAYOUT_ENABLED) {
        setImmediate(async () => {
          try {
            console.log('[Wallet] Triggering automatic payout processing for withdrawal:', withdrawal.id)
            await this.payoutService.processPayout(withdrawal.id)
          } catch (error) {
            console.error('[Wallet] Auto payout failed for withdrawal:', {
              withdrawalId: withdrawal.id,
              userId,
              amount,
              error: error instanceof Error ? error.message : 'Unknown error'
            })
            // Error already handled in payoutService (status updated to FAILED, money refunded)
            // No need to throw here as this is background processing
          }
        })
      } else {
        console.log('[Wallet] Auto payout disabled. Withdrawal will require manual approval:', {
          withdrawalId: withdrawal.id,
          userId,
          amount
        })
      }

      return withdrawal
    } catch (error) {
      await queryRunner.rollbackTransaction()
      console.error('[Wallet] Error requesting withdrawal:', error)
      throw error
    } finally {
      await queryRunner.release()
    }
  }

  /**
   * Get withdrawal history
   */
  public async getWithdrawalHistory(
    userId: number,
    page: number = 1,
    limit: number = 10
  ): Promise<{ withdrawals: WithdrawalEntity[]; total: number }> {
    const skip = (page - 1) * limit

    const [withdrawals, total] = await withdrawalRepository.findAndCount({
      where: { user_id: userId },
      order: { created_at: 'DESC' },
      skip,
      take: limit
    })

    return { withdrawals, total }
  }

  /**
   * Cancel withdrawal (only if PENDING)
   */
  public async cancelWithdrawal(userId: number, withdrawalId: number): Promise<void> {
    const withdrawal = await withdrawalRepository.findOne({
      where: { id: withdrawalId, user_id: userId }
    })

    if (!withdrawal) {
      throw new Error('Withdrawal not found')
    }

    if (withdrawal.status !== 'PENDING') {
      throw new Error('Can only cancel pending withdrawals')
    }

    const wallet = await this.getOrCreateWallet(userId)

    const queryRunner = AppDataSource.createQueryRunner()
    await queryRunner.connect()
    await queryRunner.startTransaction()

    try {
      // Return money to available balance
      wallet.available_balance = Number(wallet.available_balance) + Number(withdrawal.amount)
      wallet.pending_balance = Number(wallet.pending_balance) - Number(withdrawal.amount)

      await queryRunner.manager.save(WalletEntity, wallet)

      // Update withdrawal status
      withdrawal.status = 'CANCELLED'
      await queryRunner.manager.save(WithdrawalEntity, withdrawal)

      await queryRunner.commitTransaction()

      console.log('[Wallet] Withdrawal cancelled:', {
        userId,
        withdrawalId,
        amount: withdrawal.amount
      })
    } catch (error) {
      await queryRunner.rollbackTransaction()
      console.error('[Wallet] Error cancelling withdrawal:', error)
      throw new Error('Failed to cancel withdrawal')
    } finally {
      await queryRunner.release()
    }
  }
}
