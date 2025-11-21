export interface ICreatePaymentLinkRequest {
  orderCode: string
  amount: number
  description: string
  buyerName?: string
  buyerEmail?: string
  buyerPhone?: string
  buyerAddress?: string
  items?: IPaymentItem[]
  returnUrl?: string
  cancelUrl?: string
}

export interface IPaymentItem {
  name: string
  quantity: number
  price: number
}

export interface ICreatePaymentLinkResponse {
  code: string
  desc: string
  data: {
    bin: string
    accountNumber: string
    accountName: string
    amount: number
    description: string
    orderCode: string
    currency: string
    paymentLinkId: string
    status: string
    checkoutUrl: string
    qrCode: string
  }
  signature: string
}

export interface IGetPaymentInfoRequest {
  orderCode: string
}

export interface IGetPaymentInfoResponse {
  code: string
  desc: string
  data: {
    id: string
    orderCode: string
    amount: number
    amountPaid: number
    amountRemaining: number
    status: string
    createdAt: string
    transactions: IPaymentTransaction[]
  }
  signature: string
}

export interface IPaymentTransaction {
  reference: string
  amount: number
  accountNumber: string
  description: string
  transactionDateTime: string
  virtualAccountName: string
  virtualAccountNumber: string
  counterAccountBankId: string
  counterAccountBankName: string
  counterAccountName: string
  counterAccountNumber: string
}

export interface ICancelPaymentRequest {
  orderCode: string
  cancellationReason?: string
}

export interface ICancelPaymentResponse {
  code: string
  desc: string
  data: {
    orderCode: string
    status: string
  }
  signature: string
}

export enum PaymentStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  PAID = 'PAID',
  CANCELLED = 'CANCELLED',
  EXPIRED = 'EXPIRED'
}
