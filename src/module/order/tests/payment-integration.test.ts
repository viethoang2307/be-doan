import { IPayOSWebhookData } from '@/module/payos/interfaces/payos-webhook.interface'
import { PayOSClientService } from '@/module/payos/services/payos-client.service'
import { PayOSWebhookVerifierService } from '@/module/payos/services/payos-webhook-verifier.service'
import { datasetRepository } from '@/repository/datasetRepo/dataset.repository'
import { orderRepository } from '@/repository/orderRepo/order.repository'
import { paymentLogRepository } from '@/repository/paymentLogRepo/paymentLog.repository'
import { container } from 'tsyringe'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { OrderService } from '../services/order.service'
import { PaymentProcessorService } from '../services/payment-processor.service'

describe('PayOS Payment Integration Tests', () => {
  let orderService: OrderService
  let paymentProcessor: PaymentProcessorService
  let webhookVerifier: PayOSWebhookVerifierService
  let payosClient: PayOSClientService

  beforeEach(() => {
    // Resolve services from container
    orderService = container.resolve(OrderService)
    paymentProcessor = container.resolve(PaymentProcessorService)
    webhookVerifier = container.resolve(PayOSWebhookVerifierService)
    payosClient = container.resolve(PayOSClientService)
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('Order Creation with PayOS Payment Link', () => {
    it('should create order with PayOS payment link successfully', async () => {
      // Mock dataset
      const mockDataset = {
        id: 1,
        name: 'Test Dataset',
        price: 100000,
        visibility: 'public',
        user: { id: 2, name: 'Seller' }
      }

      // Mock PayOS response
      const mockPayOSResponse = {
        code: '00',
        desc: 'Success',
        data: {
          bin: '970422',
          accountNumber: '1234567890',
          accountName: 'NGUYEN VAN A',
          amount: 100000,
          description: 'Purchase dataset: Test Dataset',
          orderCode: 'ORD20231121001',
          currency: 'VND',
          paymentLinkId: 'abc123',
          status: 'PENDING',
          checkoutUrl: 'https://pay.payos.vn/abc123',
          qrCode: '00020101021238...'
        },
        signature: 'signature123'
      }

      // Mock repository and service calls
      vi.spyOn(datasetRepository, 'findOne').mockResolvedValue(mockDataset as any)
      vi.spyOn(orderRepository, 'findOne').mockResolvedValue(null)
      vi.spyOn(payosClient, 'createPaymentLink').mockResolvedValue(mockPayOSResponse)
      vi.spyOn(orderRepository, 'create').mockReturnValue({} as any)
      vi.spyOn(orderRepository, 'save').mockResolvedValue({ id: 1 } as any)

      const result = await orderService.createOrder({
        datasetId: 1,
        user: { id: 1, name: 'Buyer' }
      } as any)

      expect(result).toBeDefined()
      expect(payosClient.createPaymentLink).toHaveBeenCalled()
    })

    it('should handle PayOS API failure gracefully', async () => {
      const mockDataset = {
        id: 1,
        name: 'Test Dataset',
        price: 100000,
        visibility: 'public',
        user: { id: 2, name: 'Seller' }
      }

      vi.spyOn(datasetRepository, 'findOne').mockResolvedValue(mockDataset as any)
      vi.spyOn(orderRepository, 'findOne').mockResolvedValue(null)
      vi.spyOn(payosClient, 'createPaymentLink').mockRejectedValue(new Error('PayOS API error'))

      await expect(
        orderService.createOrder({
          datasetId: 1,
          user: { id: 1, name: 'Buyer' }
        } as any)
      ).rejects.toThrow('Failed to create payment link')
    })
  })

  describe('Webhook Processing', () => {
    it('should process valid webhook successfully', async () => {
      const webhookData: IPayOSWebhookData = {
        orderCode: 'ORD20231121001',
        amount: 100000,
        description: 'Payment for dataset',
        accountNumber: '1234567890',
        reference: 'TXN123456789',
        transactionDateTime: '2023-11-21T10:30:00Z',
        currency: 'VND',
        paymentLinkId: 'abc123',
        code: '00',
        desc: 'Success'
      }

      const mockOrder = {
        id: 1,
        order_code: 'ORD20231121001',
        amount: 100000,
        status: 'PENDING_PAYMENT',
        buyer_id: 1,
        seller_id: 2,
        dataset_id: 1
      }

      vi.spyOn(paymentLogRepository, 'findOne').mockResolvedValue(null)
      vi.spyOn(orderRepository, 'findOne').mockResolvedValue(mockOrder as any)

      const result = await paymentProcessor.processPaymentWebhook(webhookData)

      expect(result.success).toBe(true)
      expect(result.message).toContain('successfully')
    })

    it('should reject webhook with invalid signature', async () => {
      const webhookPayload = {
        code: '00',
        desc: 'Success',
        data: {
          orderCode: 'ORD20231121001',
          amount: 100000,
          reference: 'TXN123456789'
        } as IPayOSWebhookData,
        signature: 'valid_signature'
      }

      const invalidSignature = 'invalid_signature'

      const result = webhookVerifier.verifyWebhookSignature(webhookPayload, invalidSignature)

      expect(result.isValid).toBe(false)
      expect(result.message).toContain('Invalid')
    })

    it('should handle duplicate webhook (idempotency)', async () => {
      const webhookData: IPayOSWebhookData = {
        orderCode: 'ORD20231121001',
        amount: 100000,
        description: 'Payment for dataset',
        accountNumber: '1234567890',
        reference: 'TXN123456789',
        transactionDateTime: '2023-11-21T10:30:00Z',
        currency: 'VND',
        paymentLinkId: 'abc123',
        code: '00',
        desc: 'Success'
      }

      const existingLog = {
        id: 1,
        transaction_id: 'TXN123456789',
        order_id: 1
      }

      vi.spyOn(paymentLogRepository, 'findOne').mockResolvedValue(existingLog as any)

      const result = await paymentProcessor.processPaymentWebhook(webhookData)

      expect(result.success).toBe(true)
      expect(result.alreadyProcessed).toBe(true)
      expect(result.message).toContain('already processed')
    })

    it('should reject webhook with amount mismatch', async () => {
      const webhookData: IPayOSWebhookData = {
        orderCode: 'ORD20231121001',
        amount: 200000, // Different amount
        description: 'Payment for dataset',
        accountNumber: '1234567890',
        reference: 'TXN123456789',
        transactionDateTime: '2023-11-21T10:30:00Z',
        currency: 'VND',
        paymentLinkId: 'abc123',
        code: '00',
        desc: 'Success'
      }

      const mockOrder = {
        id: 1,
        order_code: 'ORD20231121001',
        amount: 100000, // Original amount
        status: 'PENDING_PAYMENT'
      }

      vi.spyOn(paymentLogRepository, 'findOne').mockResolvedValue(null)
      vi.spyOn(orderRepository, 'findOne').mockResolvedValue(mockOrder as any)

      const result = await paymentProcessor.processPaymentWebhook(webhookData)

      expect(result.success).toBe(false)
      expect(result.message).toContain('Amount mismatch')
    })

    it('should reject webhook for non-existent order', async () => {
      const webhookData: IPayOSWebhookData = {
        orderCode: 'ORD99999999999',
        amount: 100000,
        description: 'Payment for dataset',
        accountNumber: '1234567890',
        reference: 'TXN123456789',
        transactionDateTime: '2023-11-21T10:30:00Z',
        currency: 'VND',
        paymentLinkId: 'abc123',
        code: '00',
        desc: 'Success'
      }

      vi.spyOn(paymentLogRepository, 'findOne').mockResolvedValue(null)
      vi.spyOn(orderRepository, 'findOne').mockResolvedValue(null)

      const result = await paymentProcessor.processPaymentWebhook(webhookData)

      expect(result.success).toBe(false)
      expect(result.message).toContain('Order not found')
    })
  })

  describe('Database Transaction Rollback', () => {
    it('should rollback transaction on payment log creation failure', async () => {
      const webhookData: IPayOSWebhookData = {
        orderCode: 'ORD20231121001',
        amount: 100000,
        description: 'Payment for dataset',
        accountNumber: '1234567890',
        reference: 'TXN123456789',
        transactionDateTime: '2023-11-21T10:30:00Z',
        currency: 'VND',
        paymentLinkId: 'abc123',
        code: '00',
        desc: 'Success'
      }

      const mockOrder = {
        id: 1,
        order_code: 'ORD20231121001',
        amount: 100000,
        status: 'PENDING_PAYMENT'
      }

      vi.spyOn(paymentLogRepository, 'findOne').mockResolvedValue(null)
      vi.spyOn(orderRepository, 'findOne').mockResolvedValue(mockOrder as any)

      // Mock transaction failure
      vi.spyOn(orderRepository, 'save').mockRejectedValue(new Error('Database error'))

      const result = await paymentProcessor.processPaymentWebhook(webhookData)

      expect(result.success).toBe(false)
      expect(result.message).toContain('Failed')
    })
  })
})
