/**
 * PayOS validation utilities
 * Ensures all data meets PayOS API requirements
 */

export interface PayOSValidationResult {
  isValid: boolean
  errors: string[]
}

/**
 * Validate amount for PayOS
 * Must be positive integer
 */
export function validateAmount(amount: number): PayOSValidationResult {
  const errors: string[] = []

  if (!amount || isNaN(amount)) {
    errors.push('Amount is required and must be a number')
  } else if (amount <= 0) {
    errors.push('Amount must be greater than 0')
  } else if (!Number.isInteger(amount)) {
    // Will be rounded, but warn
    console.warn(`[PayOS] Amount ${amount} will be rounded to ${Math.round(amount)}`)
  }

  return {
    isValid: errors.length === 0,
    errors
  }
}

/**
 * Validate description for PayOS
 * Max 25 characters
 */
export function validateDescription(description: string): PayOSValidationResult {
  const errors: string[] = []

  if (!description || description.trim().length === 0) {
    errors.push('Description is required')
  } else if (description.length > 25) {
    errors.push('Description must be maximum 25 characters')
  }

  return {
    isValid: errors.length === 0,
    errors
  }
}

/**
 * Validate order code for PayOS
 * Must be valid integer
 */
export function validateOrderCode(orderCode: string | number): PayOSValidationResult {
  const errors: string[] = []

  if (!orderCode) {
    errors.push('Order code is required')
  } else {
    const numericCode = Number(orderCode)
    if (isNaN(numericCode)) {
      errors.push('Order code must be a valid number')
    } else if (numericCode <= 0) {
      errors.push('Order code must be greater than 0')
    }
  }

  return {
    isValid: errors.length === 0,
    errors
  }
}

/**
 * Sanitize description to meet PayOS requirements
 */
export function sanitizeDescription(description: string): string {
  if (!description) {
    return 'Thanh toan don hang'
  }
  return description.substring(0, 25).trim()
}

/**
 * Sanitize amount to meet PayOS requirements
 */
export function sanitizeAmount(amount: number): number {
  if (!amount || amount <= 0) {
    throw new Error('Invalid amount')
  }
  return Math.round(amount)
}

/**
 * Validate complete PayOS payment request
 */
export function validatePaymentRequest(data: {
  orderCode: string | number
  amount: number
  description: string
}): PayOSValidationResult {
  const allErrors: string[] = []

  const orderCodeValidation = validateOrderCode(data.orderCode)
  if (!orderCodeValidation.isValid) {
    allErrors.push(...orderCodeValidation.errors)
  }

  const amountValidation = validateAmount(data.amount)
  if (!amountValidation.isValid) {
    allErrors.push(...amountValidation.errors)
  }

  const descriptionValidation = validateDescription(data.description)
  if (!descriptionValidation.isValid) {
    allErrors.push(...descriptionValidation.errors)
  }

  return {
    isValid: allErrors.length === 0,
    errors: allErrors
  }
}
