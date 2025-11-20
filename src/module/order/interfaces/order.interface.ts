/**
 * Create order request interface
 */
export interface ICreateOrderRequest {
  datasetId: number
  paymentMethod?: string
  transferNote?: string
  qrContent?: string
  user: any // Authenticated user (buyer)
}

/**
 * Update order request interface
 */
export interface IUpdateOrderRequest {
  status?: string // PENDING, PAID, CANCELLED, etc.
  paymentMethod?: string
  transferNote?: string
  qrContent?: string
  paymentTime?: Date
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

