/**
 * Create order request interface
 */
export interface ICreateOrderRequest {
  datasetId: number
  user: any // Authenticated user (buyer)
}

/**
 * Update order request interface
 */
export interface IUpdateOrderRequest {
  status: string // PENDING_PAYMENT, PAID, FAILED, CANCELLED
}

/**
 * Order filter interface
 */
export interface IOrderFilter {
  buyerId?: number
  sellerId?: number
  datasetId?: number
  status?: string
  page?: number
  limit?: number
}

/**
 * Date range filter interface for seller statistics
 */
export interface IDateRangeFilter {
  startDate?: string // Format: yyyy-mm-dd
  endDate?: string // Format: yyyy-mm-dd
  page?: number
  limit?: number
}

/**
 * Seller order statistics response
 */
export interface ISellerOrderStatistics {
  totalRevenue: number
  totalOrders: number
  successfulOrders: number
  uniqueCustomers: number
}

/**
 * Seller order item for list response
 */
export interface ISellerOrderItem {
  date: Date
  orderCode: string
  buyerName: string
  datasetName: string
  amount: number
  status: string
}
