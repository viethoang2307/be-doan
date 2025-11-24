/**
 * Bank BIN Code Mapping
 * Maps bank codes to PayOS BIN codes
 */

export const BANK_BIN_MAPPING: Record<string, string> = {
  VCB: '970436', // Vietcombank
  TCB: '970407', // Techcombank
  MB: '970422', // MB Bank
  VIB: '970441', // VIB
  ACB: '970416', // ACB
  VPB: '970432', // VPBank
  TPB: '970423', // TPBank
  STB: '970403', // Sacombank
  HDB: '970437', // HDBank
  BIDV: '970418', // BIDV
  AGR: '970405', // Agribank
  OCB: '970448', // OCB
  MSB: '970426', // MSB
  NAB: '970428', // Nam A Bank
  VAB: '970427', // VietA Bank
  SCB: '970429', // SCB
  SHB: '970443', // SHB
  EIB: '970431', // Eximbank
  SEA: '970440', // SeABank
  CAKE: '546034' // CAKE by VPBank
}

/**
 * Get BIN code from bank code
 */
export function getBankBIN(bankCode: string): string | null {
  return BANK_BIN_MAPPING[bankCode] || null
}

/**
 * Validate if bank code has BIN mapping
 */
export function hasBankBIN(bankCode: string): boolean {
  return bankCode in BANK_BIN_MAPPING
}
