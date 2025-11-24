import { WalletEntity } from '@/models/entity/wallet.entity'
import { WithdrawalEntity } from '@/models/entity/withdrawal.entity'
import { PayOSClientService } from '@/module/payos/services/payos-client.service'
import { AppDataSource } from '@/repository/data-source'
import { withdrawalRepository } from '@/repository/withdrawalRepo/withdrawal.repository'
import { inject, injectable } from 'tsyringe'

@injectable()
export class PayoutService {
  constructor(@inject(PayOSClientService) private payosClient: PayOSClientService) {}

  /**
   * Process payout - Call PayOS API to transfer money
   */
  public async processPayout(withdrawalId: number): Promise<void> {
    // Get withdrawal request
    const withdrawal = await withdrawalRepository.findOne({
      where: { id: withdrawalId },
      relations: ['user']
    })

    if (!withdrawal) {
      throw new Error('Withdrawal request not found')
    }

    if (withdrawal.status !== 'PENDING') {
      throw new Error(`Cannot process withdrawal with status: ${withdrawal.status}`)
    }

    try {
      // Update status to PROCESSING
      withdrawal.status = 'PROCESSING'
      await withdrawalRepository.save(withdrawal)

      // Call PayOS Payout API
      const payoutResponse = await this.payosClient.createPayout({
        amount: Number(withdrawal.amount),
        bankCode: withdrawal.bank_code,
        accountNumber: withdrawal.account_number,
        accountName: withdrawal.account_holder,
        description: `Withdrawal #${withdrawal.id}`,
        referenceId: `withdrawal_${withdrawal.id}_${Date.now()}`
      })

      // Save PayOS transaction ID
      withdrawal.payos_transaction_id = payoutResponse.data.id
      await withdrawalRepository.save(withdrawal)

      console.log('[Payout] PayOS payout created:', {
        withdrawalId: withdrawal.id,
        payosTransactionId: payoutResponse.data.id,
        amount: withdrawal.amount
      })

      // Note: Status will be updated to SUCCESS/FAILED via callback
    } catch (error) {
      // Update status to FAILED
      withdrawal.status = 'FAILED'
      withdrawal.failure_reason = error instanceof Error ? error.message : 'Unknown error'
      await withdrawalRepository.save(withdrawal)

      // Return money to available balance
      await this.refundWithdrawal(withdrawal.user_id, Number(withdrawal.amount))

      console.error('[Payout] Failed to process payout:', {
        withdrawalId: withdrawal.id,
        error: error instanceof Error ? error.message : 'Unknown error'
      })

      throw error
    }
  }

  /**
   * Handle payout callback from PayOS
   */
  public async handlePayoutCallback(callbackData: {
    id: string
    status: string
    failureReason?: string
  }): Promise<void> {
    // Find withdrawal by PayOS transaction ID
    const withdrawal = await withdrawalRepository.findOne({
      where: { payos_transaction_id: callbackData.id }
    })

    if (!withdrawal) {
      console.warn('[Payout] Withdrawal not found for PayOS transaction:', callbackData.id)
      return
    }

    // Check if withdrawal is already processed (idempotency)
    if (withdrawal.status === 'SUCCESS' || withdrawal.status === 'FAILED') {
      console.log('[Payout] Withdrawal already processed, skipping:', {
        withdrawalId: withdrawal.id,
        currentStatus: withdrawal.status,
        callbackStatus: callbackData.status
      })
      return
    }

    const queryRunner = AppDataSource.createQueryRunner()
    await queryRunner.connect()
    await queryRunner.startTransaction()

    try {
      if (callbackData.status === 'SUCCESS') {
        // Payout successful - deduct from wallet
        const wallet = await queryRunner.manager.findOne(WalletEntity, {
          where: { user_id: withdrawal.user_id }
        })

        if (!wallet) {
          throw new Error(`Wallet not found for user: ${withdrawal.user_id}`)
        }

        // Validate balance before deduction
        const currentPendingBalance = Number(wallet.pending_balance)
        const currentBalance = Number(wallet.balance)
        const withdrawalAmount = Number(withdrawal.amount)

        if (currentPendingBalance < withdrawalAmount) {
          throw new Error(
            `Insufficient pending balance. Required: ${withdrawalAmount}, Available: ${currentPendingBalance}`
          )
        }

        if (currentBalance < withdrawalAmount) {
          throw new Error(`Insufficient balance. Required: ${withdrawalAmount}, Available: ${currentBalance}`)
        }

        // Deduct from pending_balance and balance
        wallet.pending_balance = currentPendingBalance - withdrawalAmount
        wallet.balance = currentBalance - withdrawalAmount
        await queryRunner.manager.save(WalletEntity, wallet)

        // Update withdrawal status
        withdrawal.status = 'SUCCESS'
        withdrawal.processed_at = new Date()
        await queryRunner.manager.save(WithdrawalEntity, withdrawal)

        await queryRunner.commitTransaction()

        console.log('[Payout] Withdrawal completed successfully:', {
          withdrawalId: withdrawal.id,
          userId: withdrawal.user_id,
          amount: withdrawalAmount,
          newBalance: wallet.balance,
          newAvailableBalance: wallet.available_balance,
          newPendingBalance: wallet.pending_balance
        })
      } else if (callbackData.status === 'FAILED') {
        // Payout failed - return money to available balance
        const wallet = await queryRunner.manager.findOne(WalletEntity, {
          where: { user_id: withdrawal.user_id }
        })

        if (!wallet) {
          throw new Error(`Wallet not found for user: ${withdrawal.user_id}`)
        }

        const withdrawalAmount = Number(withdrawal.amount)

        // Return to available_balance from pending_balance
        wallet.available_balance = Number(wallet.available_balance) + withdrawalAmount
        wallet.pending_balance = Number(wallet.pending_balance) - withdrawalAmount
        await queryRunner.manager.save(WalletEntity, wallet)

        // Update withdrawal status
        withdrawal.status = 'FAILED'
        withdrawal.failure_reason = callbackData.failureReason || 'Payout failed'
        withdrawal.processed_at = new Date()
        await queryRunner.manager.save(WithdrawalEntity, withdrawal)

        await queryRunner.commitTransaction()

        console.log('[Payout] Withdrawal failed, money refunded:', {
          withdrawalId: withdrawal.id,
          userId: withdrawal.user_id,
          amount: withdrawalAmount,
          reason: callbackData.failureReason,
          newBalance: wallet.balance,
          newAvailableBalance: wallet.available_balance,
          newPendingBalance: wallet.pending_balance
        })
      } else {
        // Unknown status - just log and skip
        await queryRunner.rollbackTransaction()
        console.warn('[Payout] Unknown callback status, skipping:', {
          withdrawalId: withdrawal.id,
          status: callbackData.status
        })
        return
      }
    } catch (error) {
      await queryRunner.rollbackTransaction()
      console.error('[Payout] Error handling callback:', {
        withdrawalId: withdrawal.id,
        payosTransactionId: callbackData.id,
        status: callbackData.status,
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined
      })
      throw error
    } finally {
      await queryRunner.release()
    }
  }

  /**
   * Refund withdrawal - return money to available balance
   * Used when payout processing fails before reaching PayOS
   */
  private async refundWithdrawal(userId: number, amount: number): Promise<void> {
    const queryRunner = AppDataSource.createQueryRunner()
    await queryRunner.connect()
    await queryRunner.startTransaction()

    try {
      const wallet = await queryRunner.manager.findOne(WalletEntity, {
        where: { user_id: userId }
      })

      if (!wallet) {
        throw new Error(`Wallet not found for user: ${userId}`)
      }

      // Refund: add back to available_balance, deduct from pending_balance
      wallet.available_balance = Number(wallet.available_balance) + amount
      wallet.pending_balance = Number(wallet.pending_balance) - amount
      await queryRunner.manager.save(WalletEntity, wallet)

      await queryRunner.commitTransaction()

      console.log('[Payout] Money refunded to wallet:', {
        userId,
        amount,
        newAvailableBalance: wallet.available_balance,
        newPendingBalance: wallet.pending_balance
      })
    } catch (error) {
      await queryRunner.rollbackTransaction()
      console.error('[Payout] Error refunding withdrawal:', {
        userId,
        amount,
        error: error instanceof Error ? error.message : 'Unknown error'
      })
      throw error
    } finally {
      await queryRunner.release()
    }
  }
}
