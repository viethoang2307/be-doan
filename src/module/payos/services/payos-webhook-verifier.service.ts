import crypto from 'crypto'
import { injectable } from 'tsyringe'
import { payosConfig } from '../config/payos.config'
import {
  IPayOSWebhookData,
  IPayOSWebhookPayload,
  IWebhookVerificationResult
} from '../interfaces/payos-webhook.interface'

@injectable()
export class PayOSWebhookVerifierService {
  /**
   * Verify webhook signature using HMAC-SHA256
   * Uses constant-time comparison to prevent timing attacks
   */
  public verifyWebhookSignature(payload: IPayOSWebhookPayload, receivedSignature: string): IWebhookVerificationResult {
    try {
      // Log verification attempt
      console.log('[PayOS Webhook] Verification attempt', {
        orderCode: payload.data?.orderCode,
        timestamp: new Date().toISOString()
      })

      // Validate payload structure
      if (!this.isValidPayloadStructure(payload)) {
        console.warn('[PayOS Webhook] Invalid payload structure', {
          payload
        })
        return {
          isValid: false,
          message: 'Invalid webhook payload structure'
        }
      }

      // Generate expected signature
      const expectedSignature = this.generateWebhookSignature(payload.data)

      // Use constant-time comparison
      const isValid = this.constantTimeCompare(receivedSignature, expectedSignature)

      if (isValid) {
        console.log('[PayOS Webhook] Signature verified successfully', {
          orderCode: payload.data.orderCode
        })
        return {
          isValid: true,
          data: payload.data
        }
      } else {
        console.warn('[PayOS Webhook] Signature verification failed', {
          orderCode: payload.data?.orderCode,
          receivedSignature: receivedSignature.substring(0, 10) + '...',
          expectedSignature: expectedSignature.substring(0, 10) + '...'
        })
        return {
          isValid: false,
          message: 'Invalid webhook signature'
        }
      }
    } catch (error) {
      console.error('[PayOS Webhook] Verification error', {
        error: error instanceof Error ? error.message : 'Unknown error',
        orderCode: payload.data?.orderCode
      })
      return {
        isValid: false,
        message: 'Webhook verification error'
      }
    }
  }

  /**
   * Generate HMAC-SHA256 signature for webhook data
   */
  private generateWebhookSignature(data: IPayOSWebhookData): string {
    // Sort data object keys alphabetically for consistent signature
    const sortedData = this.sortObject(data)
    const dataString = JSON.stringify(sortedData)

    const signature = crypto.createHmac('sha256', payosConfig.getChecksumKey()).update(dataString).digest('hex')

    return signature
  }

  /**
   * Sort object keys alphabetically
   */
  private sortObject(obj: any): any {
    if (typeof obj !== 'object' || obj === null) {
      return obj
    }

    if (Array.isArray(obj)) {
      return obj.map((item) => this.sortObject(item))
    }

    const sortedKeys = Object.keys(obj).sort()
    const sortedObj: any = {}

    for (const key of sortedKeys) {
      sortedObj[key] = this.sortObject(obj[key])
    }

    return sortedObj
  }

  /**
   * Constant-time string comparison to prevent timing attacks
   */
  private constantTimeCompare(a: string, b: string): boolean {
    if (a.length !== b.length) {
      return false
    }

    let result = 0
    for (let i = 0; i < a.length; i++) {
      result |= a.charCodeAt(i) ^ b.charCodeAt(i)
    }

    return result === 0
  }

  /**
   * Validate webhook payload structure
   */
  private isValidPayloadStructure(payload: IPayOSWebhookPayload): boolean {
    if (!payload || typeof payload !== 'object') {
      return false
    }

    if (!payload.data || typeof payload.data !== 'object') {
      return false
    }

    const requiredFields: (keyof IPayOSWebhookData)[] = ['orderCode', 'amount', 'reference', 'transactionDateTime']

    for (const field of requiredFields) {
      if (!payload.data[field]) {
        return false
      }
    }

    return true
  }

  /**
   * Parse and validate webhook data
   */
  public parseWebhookData(rawPayload: any): IPayOSWebhookPayload | null {
    try {
      // If payload is string, parse it
      const payload = typeof rawPayload === 'string' ? JSON.parse(rawPayload) : rawPayload

      // Validate structure
      if (!this.isValidPayloadStructure(payload)) {
        console.warn('[PayOS Webhook] Failed to parse webhook data', {
          payload
        })
        return null
      }

      return payload as IPayOSWebhookPayload
    } catch (error) {
      console.error('[PayOS Webhook] Parse error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      })
      return null
    }
  }
}
