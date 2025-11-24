import axios, { AxiosError, AxiosInstance } from 'axios'
import crypto from 'crypto'
import { injectable } from 'tsyringe'
import { payosConfig } from '../config/payos.config'
import {
  ICancelPaymentRequest,
  ICancelPaymentResponse,
  ICreatePaymentLinkRequest,
  ICreatePaymentLinkResponse,
  ICreatePayoutRequest,
  ICreatePayoutResponse,
  IGetPaymentInfoRequest,
  IGetPaymentInfoResponse
} from '../interfaces/payos-payment.interface'

@injectable()
export class PayOSClientService {
  private httpClient: AxiosInstance

  constructor() {
    this.httpClient = axios.create({
      baseURL: payosConfig.getBaseUrl(),
      headers: {
        'Content-Type': 'application/json',
        'x-client-id': payosConfig.getClientId(),
        'x-api-key': payosConfig.getApiKey()
      },
      timeout: 30000
    })
  }

  /**
   * Generate signature for PayOS API request
   * PayOS uses specific fields for signature: amount, cancelUrl, description, orderCode, returnUrl
   */
  private generateSignature(data: any): string {
    // PayOS signature only uses specific fields in specific order
    const signatureData: any = {
      amount: data.amount,
      cancelUrl: data.cancelUrl || '',
      description: data.description,
      orderCode: data.orderCode,
      returnUrl: data.returnUrl || ''
    }

    // Sort keys alphabetically
    const sortedKeys = Object.keys(signatureData).sort()

    // Create signature string: key1=value1&key2=value2
    const signatureString = sortedKeys.map((key) => `${key}=${signatureData[key]}`).join('&')

    console.log('[PayOS] Signature string:', signatureString)

    const signature = crypto.createHmac('sha256', payosConfig.getChecksumKey()).update(signatureString).digest('hex')

    console.log('[PayOS] Generated signature:', signature)

    return signature
  }

  /**
   * Validate and sanitize PayOS request data
   */
  private validatePayOSRequest(request: ICreatePaymentLinkRequest): void {
    // Validate amount (must be positive integer)
    if (!request.amount || request.amount <= 0) {
      throw new Error('Amount must be greater than 0')
    }

    // Validate description (max 25 characters)
    if (!request.description || request.description.length === 0) {
      throw new Error('Description is required')
    }
    if (request.description.length > 25) {
      throw new Error('Description must be maximum 25 characters')
    }

    // Validate orderCode
    if (!request.orderCode) {
      throw new Error('Order code is required')
    }
  }

  /**
   * Create payment link with PayOS
   */
  public async createPaymentLink(request: ICreatePaymentLinkRequest): Promise<ICreatePaymentLinkResponse> {
    try {
      // Validate request
      this.validatePayOSRequest(request)

      // Build request data with proper types
      const requestData: any = {
        orderCode: Number(request.orderCode),
        amount: Math.round(request.amount), // Ensure integer
        description: request.description.substring(0, 25) // Ensure max 25 chars
      }

      // Add optional fields only if provided
      if (request.buyerName) requestData.buyerName = request.buyerName
      if (request.buyerEmail) requestData.buyerEmail = request.buyerEmail
      if (request.buyerPhone) requestData.buyerPhone = request.buyerPhone
      if (request.buyerAddress) requestData.buyerAddress = request.buyerAddress

      // Validate and add items
      if (request.items && request.items.length > 0) {
        requestData.items = request.items.map((item) => ({
          name: item.name.substring(0, 50), // Limit name length
          quantity: item.quantity,
          price: Math.round(item.price) // Ensure integer
        }))
      }

      if (request.returnUrl) requestData.returnUrl = request.returnUrl
      if (request.cancelUrl) requestData.cancelUrl = request.cancelUrl

      const signature = this.generateSignature(requestData)

      console.log('[PayOS] Request data:', JSON.stringify(requestData, null, 2))

      const response = await this.httpClient.post<ICreatePaymentLinkResponse>('/v2/payment-requests', {
        ...requestData,
        signature
      })

      console.log('[PayOS] Response:', response.data)

      if (response.data.code !== '00') {
        throw new Error(`PayOS API error: ${response.data.desc}`)
      }

      return response.data
    } catch (error) {
      this.handlePayOSError(error, 'createPaymentLink')
      throw error
    }
  }

  /**
   * Get payment information by order code
   */
  public async getPaymentInfo(request: IGetPaymentInfoRequest): Promise<IGetPaymentInfoResponse> {
    try {
      const response = await this.httpClient.get<IGetPaymentInfoResponse>(`/v2/payment-requests/${request.orderCode}`)

      if (response.data.code !== '00') {
        throw new Error(`PayOS API error: ${response.data.desc}`)
      }

      return response.data
    } catch (error) {
      this.handlePayOSError(error, 'getPaymentInfo')
      throw error
    }
  }

  /**
   * Cancel payment by order code
   */
  public async cancelPayment(request: ICancelPaymentRequest): Promise<ICancelPaymentResponse> {
    try {
      const requestData = {
        orderCode: request.orderCode,
        cancellationReason: request.cancellationReason || 'User cancelled'
      }

      const response = await this.httpClient.post<ICancelPaymentResponse>(
        `/v2/payment-requests/${request.orderCode}/cancel`,
        requestData
      )

      if (response.data.code !== '00') {
        throw new Error(`PayOS API error: ${response.data.desc}`)
      }

      return response.data
    } catch (error) {
      this.handlePayOSError(error, 'cancelPayment')
      throw error
    }
  }

  /**
   * Handle PayOS API errors
   */
  private handlePayOSError(error: any, method: string): void {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError

      if (axiosError.response) {
        console.error(`PayOS ${method} error:`, {
          status: axiosError.response.status,
          data: axiosError.response.data,
          method
        })
      } else if (axiosError.request) {
        console.error(`PayOS ${method} network error:`, {
          message: axiosError.message,
          method
        })
      } else {
        console.error(`PayOS ${method} error:`, {
          message: axiosError.message,
          method
        })
      }
    } else {
      console.error(`PayOS ${method} unexpected error:`, error)
    }
  }

  /**
   * Create payout (transfer money to bank account)
   * Uses separate payout credentials if configured
   */
  public async createPayout(request: ICreatePayoutRequest): Promise<ICreatePayoutResponse> {
    try {
      // Import bank BIN mapping
      const { getBankBIN } = await import('../utils/bank-bin-mapping')

      // Validate payout request
      if (!request.amount || request.amount <= 0) {
        throw new Error('Payout amount must be greater than 0')
      }
      if (!request.bankCode || request.bankCode.trim().length === 0) {
        throw new Error('Bank code is required')
      }
      if (!request.accountNumber || request.accountNumber.trim().length === 0) {
        throw new Error('Account number is required')
      }
      if (!request.accountName || request.accountName.trim().length === 0) {
        throw new Error('Account name is required')
      }

      // Get BIN code from bank code
      const bankBIN = getBankBIN(request.bankCode.trim())
      if (!bankBIN) {
        throw new Error(`Bank BIN not found for bank code: ${request.bankCode}`)
      }

      // Generate unique reference ID if not provided
      const referenceId = request.referenceId || `payout_${Date.now()}_${Math.random().toString(36).substring(7)}`

      // PayOS Payout API format
      const requestData = {
        referenceId: referenceId,
        amount: Math.round(request.amount), // Ensure integer
        description: (request.description || 'Withdrawal').substring(0, 100), // Limit description length
        toBin: bankBIN, // Bank BIN code
        toAccountNumber: request.accountNumber.trim(),
        category: ['withdrawal'] // Category array
      }

      // Generate idempotency key (unique for each request)
      const idempotencyKey = `${referenceId}_${Date.now()}`

      // Generate signature using PayOS official method
      // Sort object keys alphabetically
      const sortedData = Object.keys(requestData)
        .sort()
        .reduce(
          (obj: Record<string, any>, key) => {
            obj[key] = (requestData as any)[key]
            return obj
          },
          {} as Record<string, any>
        )

      // Convert to query string with PayOS rules
      const signatureString = Object.keys(sortedData)
        .filter((key) => sortedData[key] !== undefined)
        .map((key) => {
          let value = sortedData[key]

          // Handle arrays - convert to JSON string
          if (value && Array.isArray(value)) {
            value = JSON.stringify(value)
          }

          // Handle null/undefined - convert to empty string
          if ([null, undefined, 'undefined', 'null'].includes(value)) {
            value = ''
          }

          return `${key}=${value}`
        })
        .join('&')

      console.log('[PayOS Payout] Signature string:', signatureString)

      // Create HMAC SHA256 signature with PAYOUT checksum key
      const signature = crypto
        .createHmac('sha256', payosConfig.getPayoutChecksumKey())
        .update(signatureString)
        .digest('hex')

      console.log('[PayOS Payout] Generated signature:', signature)

      console.log('[PayOS] Creating payout with payout credentials:', {
        referenceId: requestData.referenceId,
        amount: requestData.amount,
        description: requestData.description,
        toBin: requestData.toBin,
        toAccountNumber: requestData.toAccountNumber.substring(0, 4) + '****', // Mask account number
        bankCode: request.bankCode,
        category: requestData.category,
        usingPayoutCredentials: true,
        idempotencyKey,
        signaturePreview: signature.substring(0, 20) + '...'
      })

      // Use payout-specific credentials for this request
      const response = await axios.post<ICreatePayoutResponse>(`${payosConfig.getBaseUrl()}/v1/payouts`, requestData, {
        headers: {
          'Content-Type': 'application/json',
          'x-client-id': payosConfig.getPayoutClientId(),
          'x-api-key': payosConfig.getPayoutApiKey(),
          'x-idempotency-key': idempotencyKey,
          'x-signature': signature
        },
        timeout: 30000
      })

      console.log('[PayOS] Payout response:', {
        code: response.data.code,
        desc: response.data.desc,
        transactionId: response.data.data?.id,
        status: response.data.data?.status
      })

      if (response.data.code !== '00') {
        throw new Error(`PayOS Payout error: ${response.data.desc}`)
      }

      return response.data
    } catch (error) {
      this.handlePayOSError(error, 'createPayout')
      throw error
    }
  }

  /**
   * Check if running in sandbox mode
   */
  public isSandboxMode(): boolean {
    return payosConfig.isSandboxMode()
  }
}
