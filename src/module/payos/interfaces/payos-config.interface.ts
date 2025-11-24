export interface IPayOSConfig {
  clientId: string
  apiKey: string
  checksumKey: string
  baseUrl: string
  sandboxMode: boolean
  webhookUrl: string
  payoutCallbackUrl: string
  // Payout-specific credentials (if different from payment)
  payoutClientId?: string
  payoutApiKey?: string
  payoutChecksumKey?: string
}
