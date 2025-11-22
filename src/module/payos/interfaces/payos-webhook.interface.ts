export interface IPayOSWebhookPayload {
  code: string
  desc: string
  data: IPayOSWebhookData
  signature: string
}

export interface IPayOSWebhookData {
  orderCode: string
  amount: number
  description: string
  accountNumber: string
  reference: string
  transactionDateTime: string
  currency: string
  paymentLinkId: string
  code: string
  desc: string
  counterAccountBankId?: string
  counterAccountBankName?: string
  counterAccountName?: string
  counterAccountNumber?: string
  virtualAccountName?: string
  virtualAccountNumber?: string
}

export interface IWebhookVerificationResult {
  isValid: boolean
  message?: string
  data?: IPayOSWebhookData
}

export interface IProcessWebhookResult {
  success: boolean
  message: string
  orderId?: number
  alreadyProcessed?: boolean
}
