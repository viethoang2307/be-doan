/**
 * Withdrawal Configuration
 */

export const WITHDRAWAL_CONFIG = {
  // Minimum withdrawal amount (VND)
  MIN_AMOUNT: 10000, // 50,000 VND

  // Maximum withdrawal amount per transaction (VND)
  MAX_AMOUNT: 50000000, // 50,000,000 VND (50 triệu)

  // Maximum withdrawal per day (VND)
  DAILY_LIMIT: 100000000, // 100,000,000 VND (100 triệu)

  // Withdrawal fee percentage (0 = no fee)
  FEE_PERCENTAGE: 0, // 0% - Miễn phí

  // Withdrawal fee fixed amount (VND)
  FEE_FIXED: 0, // 0 VND

  // Processing time (for display only)
  PROCESSING_TIME: '1-3 ngày làm việc',

  // Auto payout enabled (set to false to require manual approval)
  AUTO_PAYOUT_ENABLED: process.env.AUTO_PAYOUT_ENABLED === 'true',

  // Supported banks
  SUPPORTED_BANKS: [
    { code: 'VCB', name: 'Vietcombank' },
    { code: 'TCB', name: 'Techcombank' },
    { code: 'MB', name: 'MB Bank' },
    { code: 'VIB', name: 'VIB' },
    { code: 'ACB', name: 'ACB' },
    { code: 'VPB', name: 'VPBank' },
    { code: 'TPB', name: 'TPBank' },
    { code: 'STB', name: 'Sacombank' },
    { code: 'HDB', name: 'HDBank' },
    { code: 'BIDV', name: 'BIDV' },
    { code: 'AGR', name: 'Agribank' },
    { code: 'OCB', name: 'OCB' },
    { code: 'MSB', name: 'MSB' },
    { code: 'NAB', name: 'Nam A Bank' },
    { code: 'VAB', name: 'VietA Bank' },
    { code: 'SCB', name: 'SCB' },
    { code: 'SHB', name: 'SHB' },
    { code: 'EIB', name: 'Eximbank' },
    { code: 'SEA', name: 'SeABank' },
    { code: 'CAKE', name: 'CAKE by VPBank' }
  ]
}

/**
 * Calculate withdrawal fee
 */
export function calculateWithdrawalFee(amount: number): number {
  const percentageFee = (amount * WITHDRAWAL_CONFIG.FEE_PERCENTAGE) / 100
  const totalFee = percentageFee + WITHDRAWAL_CONFIG.FEE_FIXED
  return Math.round(totalFee)
}

/**
 * Calculate final amount after fee
 */
export function calculateFinalAmount(amount: number): {
  requestedAmount: number
  fee: number
  finalAmount: number
} {
  const fee = calculateWithdrawalFee(amount)
  return {
    requestedAmount: amount,
    fee,
    finalAmount: amount - fee
  }
}

/**
 * Validate bank code
 */
export function isValidBankCode(bankCode: string): boolean {
  return WITHDRAWAL_CONFIG.SUPPORTED_BANKS.some((bank) => bank.code === bankCode)
}

/**
 * Get bank name by code
 */
export function getBankName(bankCode: string): string | null {
  const bank = WITHDRAWAL_CONFIG.SUPPORTED_BANKS.find((b) => b.code === bankCode)
  return bank ? bank.name : null
}
