import { IPayOSConfig } from '../interfaces/payos-config.interface'

class PayOSConfiguration {
  private config: IPayOSConfig

  constructor() {
    this.config = this.loadConfiguration()
    this.validateConfiguration()
  }

  private loadConfiguration(): IPayOSConfig {
    const sandboxMode = process.env.PAYOS_SANDBOX_MODE === 'true'

    return {
      clientId: process.env.PAYOS_CLIENT_ID || '',
      apiKey: process.env.PAYOS_API_KEY || '',
      checksumKey: process.env.PAYOS_CHECKSUM_KEY || '',
      baseUrl: process.env.PAYOS_BASE_URL || 'https://api-merchant.payos.vn',
      sandboxMode,
      webhookUrl: process.env.PAYOS_WEBHOOK_URL || '',
      payoutCallbackUrl: process.env.PAYOS_PAYOUT_CALLBACK_URL || '',
      // Payout credentials (use separate credentials if provided, otherwise use payment credentials)
      payoutClientId: process.env.PAYOS_PAYOUT_CLIENT_ID || process.env.PAYOS_CLIENT_ID || '',
      payoutApiKey: process.env.PAYOS_PAYOUT_API_KEY || process.env.PAYOS_API_KEY || '',
      payoutChecksumKey: process.env.PAYOS_PAYOUT_CHECKSUM_KEY || process.env.PAYOS_CHECKSUM_KEY || ''
    }
  }

  private validateConfiguration(): void {
    const requiredFields: (keyof IPayOSConfig)[] = ['clientId', 'apiKey', 'checksumKey', 'baseUrl']

    const missingFields = requiredFields.filter((field) => !this.config[field] || this.config[field] === '')

    if (missingFields.length > 0) {
      throw new Error(`PayOS configuration error: Missing required fields: ${missingFields.join(', ')}`)
    }

    // Validate base URL format
    try {
      new URL(this.config.baseUrl)
    } catch (error) {
      throw new Error('PayOS configuration error: Invalid baseUrl format')
    }
  }

  public getConfig(): IPayOSConfig {
    return { ...this.config }
  }

  public isSandboxMode(): boolean {
    return this.config.sandboxMode
  }

  public getBaseUrl(): string {
    return this.config.baseUrl
  }

  public getApiKey(): string {
    return this.config.apiKey
  }

  public getChecksumKey(): string {
    return this.config.checksumKey
  }

  public getClientId(): string {
    return this.config.clientId
  }

  public getWebhookUrl(): string {
    return this.config.webhookUrl
  }

  public getPayoutCallbackUrl(): string {
    return this.config.payoutCallbackUrl
  }

  public getPayoutClientId(): string {
    return this.config.payoutClientId || this.config.clientId
  }

  public getPayoutApiKey(): string {
    return this.config.payoutApiKey || this.config.apiKey
  }

  public getPayoutChecksumKey(): string {
    return this.config.payoutChecksumKey || this.config.checksumKey
  }
}

export const payosConfig = new PayOSConfiguration()
