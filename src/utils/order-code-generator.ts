import { orderRepository } from '@/repository/orderRepo/order.repository'

/**
 * Generate unique order code as integer for PayOS
 * Format: {YYYYMMDD}{HHMMSS} (timestamp-based)
 * Example: 20231121103045
 */
export async function generateOrderCode(): Promise<string> {
  const maxRetries = 10
  let retryCount = 0

  while (retryCount < maxRetries) {
    const orderCode = createOrderCode()

    // Check if order code already exists
    const existingOrder = await orderRepository.findOne({
      where: { order_code: orderCode }
    })

    if (!existingOrder) {
      return orderCode
    }

    // Wait a bit before retry to ensure different timestamp
    await new Promise((resolve) => setTimeout(resolve, 100))
    retryCount++
  }

  throw new Error('Failed to generate unique order code after maximum retries')
}

/**
 * Create order code with current timestamp
 * Format: YYYYMMDDHHMMSS (14 digits)
 */
function createOrderCode(): string {
  const now = new Date()

  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const hours = String(now.getHours()).padStart(2, '0')
  const minutes = String(now.getMinutes()).padStart(2, '0')
  const seconds = String(now.getSeconds()).padStart(2, '0')

  // Return as string but it's a valid integer
  return `${year}${month}${day}${hours}${minutes}${seconds}`
}

/**
 * Validate order code format
 */
export function isValidOrderCode(orderCode: string): boolean {
  // Format: YYYYMMDDHHMMSS (14 digits)
  const pattern = /^\d{14}$/
  return pattern.test(orderCode)
}
