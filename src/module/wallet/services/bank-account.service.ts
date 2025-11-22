import { BankAccountEntity } from '@/models/entity/bank-account.entity'
import { bankAccountRepository } from '@/repository/bankAccountRepo/bank-account.repository'
import { AppDataSource } from '@/repository/data-source'
import { injectable } from 'tsyringe'

@injectable()
export class BankAccountService {
  /**
   * Get all bank accounts for a user
   */
  public async getBankAccounts(userId: number): Promise<BankAccountEntity[]> {
    const accounts = await bankAccountRepository.find({
      where: { user_id: userId },
      order: { is_default: 'DESC', created_at: 'DESC' }
    })

    return accounts
  }

  /**
   * Get default bank account for a user
   */
  public async getDefaultBankAccount(userId: number): Promise<BankAccountEntity | null> {
    const account = await bankAccountRepository.findOne({
      where: { user_id: userId, is_default: true }
    })

    return account
  }

  /**
   * Get bank account by ID
   */
  public async getBankAccountById(userId: number, accountId: number): Promise<BankAccountEntity | null> {
    const account = await bankAccountRepository.findOne({
      where: { id: accountId, user_id: userId }
    })

    return account
  }

  /**
   * Add new bank account
   */
  public async addBankAccount(
    userId: number,
    bankInfo: {
      bankName: string
      bankCode: string
      accountNumber: string
      accountHolder: string
      isDefault?: boolean
    }
  ): Promise<BankAccountEntity> {
    // Import config for validation
    const { isValidBankCode } = await import('../config/withdrawal.config')

    // Validate bank code
    if (!isValidBankCode(bankInfo.bankCode)) {
      throw new Error('Mã ngân hàng không hợp lệ')
    }

    // Validate account number
    if (!bankInfo.accountNumber || bankInfo.accountNumber.trim().length < 6) {
      throw new Error('Số tài khoản ngân hàng không hợp lệ (tối thiểu 6 ký tự)')
    }

    // Validate account holder
    if (!bankInfo.accountHolder || bankInfo.accountHolder.trim().length < 3) {
      throw new Error('Tên chủ tài khoản không hợp lệ (tối thiểu 3 ký tự)')
    }

    // Check if account already exists
    const existingAccount = await bankAccountRepository.findOne({
      where: {
        user_id: userId,
        bank_code: bankInfo.bankCode,
        account_number: bankInfo.accountNumber
      }
    })

    if (existingAccount) {
      throw new Error('Tài khoản ngân hàng này đã được thêm trước đó')
    }

    const queryRunner = AppDataSource.createQueryRunner()
    await queryRunner.connect()
    await queryRunner.startTransaction()

    try {
      // If this is set as default, unset other defaults
      if (bankInfo.isDefault) {
        await queryRunner.manager.update(
          BankAccountEntity,
          { user_id: userId, is_default: true },
          { is_default: false }
        )
      }

      // If this is the first account, make it default
      const accountCount = await bankAccountRepository.count({
        where: { user_id: userId }
      })

      const isDefault = bankInfo.isDefault !== undefined ? bankInfo.isDefault : accountCount === 0

      // Create new bank account
      const bankAccount = queryRunner.manager.create(BankAccountEntity, {
        user_id: userId,
        bank_name: bankInfo.bankName,
        bank_code: bankInfo.bankCode,
        account_number: bankInfo.accountNumber,
        account_holder: bankInfo.accountHolder.toUpperCase(),
        is_default: isDefault
      })

      await queryRunner.manager.save(BankAccountEntity, bankAccount)

      await queryRunner.commitTransaction()

      console.log('[BankAccount] Bank account added:', {
        userId,
        accountId: bankAccount.id,
        bankCode: bankInfo.bankCode,
        isDefault
      })

      return bankAccount
    } catch (error) {
      await queryRunner.rollbackTransaction()
      console.error('[BankAccount] Error adding bank account:', error)
      throw error
    } finally {
      await queryRunner.release()
    }
  }

  /**
   * Update bank account
   */
  public async updateBankAccount(
    userId: number,
    accountId: number,
    updates: {
      bankName?: string
      accountHolder?: string
      isDefault?: boolean
    }
  ): Promise<BankAccountEntity> {
    const account = await bankAccountRepository.findOne({
      where: { id: accountId, user_id: userId }
    })

    if (!account) {
      throw new Error('Tài khoản ngân hàng không tồn tại')
    }

    const queryRunner = AppDataSource.createQueryRunner()
    await queryRunner.connect()
    await queryRunner.startTransaction()

    try {
      // If setting as default, unset other defaults
      if (updates.isDefault && !account.is_default) {
        await queryRunner.manager.update(
          BankAccountEntity,
          { user_id: userId, is_default: true },
          { is_default: false }
        )
      }

      // Update account
      if (updates.bankName) account.bank_name = updates.bankName
      if (updates.accountHolder) account.account_holder = updates.accountHolder.toUpperCase()
      if (updates.isDefault !== undefined) account.is_default = updates.isDefault

      await queryRunner.manager.save(BankAccountEntity, account)

      await queryRunner.commitTransaction()

      console.log('[BankAccount] Bank account updated:', {
        userId,
        accountId,
        updates
      })

      return account
    } catch (error) {
      await queryRunner.rollbackTransaction()
      console.error('[BankAccount] Error updating bank account:', error)
      throw error
    } finally {
      await queryRunner.release()
    }
  }

  /**
   * Delete bank account
   */
  public async deleteBankAccount(userId: number, accountId: number): Promise<void> {
    const account = await bankAccountRepository.findOne({
      where: { id: accountId, user_id: userId }
    })

    if (!account) {
      throw new Error('Tài khoản ngân hàng không tồn tại')
    }

    const queryRunner = AppDataSource.createQueryRunner()
    await queryRunner.connect()
    await queryRunner.startTransaction()

    try {
      await queryRunner.manager.delete(BankAccountEntity, { id: accountId })

      // If deleted account was default, set another account as default
      if (account.is_default) {
        const remainingAccounts = await queryRunner.manager.find(BankAccountEntity, {
          where: { user_id: userId },
          order: { created_at: 'DESC' },
          take: 1
        })

        if (remainingAccounts.length > 0) {
          remainingAccounts[0].is_default = true
          await queryRunner.manager.save(BankAccountEntity, remainingAccounts[0])
        }
      }

      await queryRunner.commitTransaction()

      console.log('[BankAccount] Bank account deleted:', {
        userId,
        accountId
      })
    } catch (error) {
      await queryRunner.rollbackTransaction()
      console.error('[BankAccount] Error deleting bank account:', error)
      throw error
    } finally {
      await queryRunner.release()
    }
  }

  /**
   * Set default bank account
   */
  public async setDefaultBankAccount(userId: number, accountId: number): Promise<BankAccountEntity> {
    const account = await bankAccountRepository.findOne({
      where: { id: accountId, user_id: userId }
    })

    if (!account) {
      throw new Error('Tài khoản ngân hàng không tồn tại')
    }

    if (account.is_default) {
      return account // Already default
    }

    const queryRunner = AppDataSource.createQueryRunner()
    await queryRunner.connect()
    await queryRunner.startTransaction()

    try {
      // Unset other defaults
      await queryRunner.manager.update(BankAccountEntity, { user_id: userId, is_default: true }, { is_default: false })

      // Set this as default
      account.is_default = true
      await queryRunner.manager.save(BankAccountEntity, account)

      await queryRunner.commitTransaction()

      console.log('[BankAccount] Default bank account set:', {
        userId,
        accountId
      })

      return account
    } catch (error) {
      await queryRunner.rollbackTransaction()
      console.error('[BankAccount] Error setting default bank account:', error)
      throw error
    } finally {
      await queryRunner.release()
    }
  }
}
