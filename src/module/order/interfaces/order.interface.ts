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
