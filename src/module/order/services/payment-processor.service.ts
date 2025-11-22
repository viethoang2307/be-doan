import { OrderEntity } from '@/models/entity/order.entity'
import { PaymentLogEntity } from '@/models/entity/paymentLog.entity'
import { IPayOSWebhookData, IProcessWebhookResult } from '@/module/payos/interfaces/payos-webhook.interface'
import { AppDataSource } from '@/repository/data-source'
import { orderRepository } from '@/repository/orderRepo/order.repository'
import { paymentLogRepository } from '@/repository/paymentLogRepo/paymentLog.repository'
import { injectable } from 'tsyringe'

@injectable()
export class PaymentProcessorService {
  /**
   * Process payment webhook with idempotency
   */
  public async processPaymentWebhook(webhookData: IPayOSWebhookData): Promise<IProcessWebhookResult> {
    try {
      // Check if transaction already processed (idempotency)
      const existingLog = await paymentLogRepository.findOne({
        where: { transaction_id: webhookData.reference }
      })

      if (existingLog) {
        console.log('[Payment Processor] Transaction already processed', {
          transactionId: webhookData.reference,
          orderCode: webhookData.orderCode
        })
        return {
          success: true,
          message: 'Transaction already processed',
          alreadyProcessed: true
        }
      }

      // Validate payment data
      const validationResult = await this.validatePaymentData(
        webhookData.orderCode,
        webhookData.amount,
        webhookData.reference
      )

      if (!validationResult.isValid) {
        console.warn('[Payment Processor] Payment validation failed', {
          orderCode: webhookData.orderCode,
          reason: validationResult.message
        })
        return {
          success: false,
          message: validationResult.message || 'Payment validation failed'
        }
      }

      // Update order status and create payment log in transaction
      const result = await this.updateOrderStatus(validationResult.order!, webhookData)

      return result
    } catch (error) {
      console.error('[Payment Processor] Error processing webhook', {
        error: error instanceof Error ? error.message : 'Unknown error',
        orderCode: webhookData.orderCode
      })
      return {
        success: false,
        message: 'Failed to process payment webhook'
      }
    }
  }

  /**
   * Validate payment data
   */
  private async validatePaymentData(
    orderCode: string,
    amount: number,
    transactionId: string
  ): Promise<{
    isValid: boolean
    message?: string
    order?: OrderEntity
  }> {
    // Find order by order_code
    const order = await orderRepository.findOne({
      where: { order_code: orderCode },
      relations: ['buyer', 'seller', 'dataset']
    })

    if (!order) {
      return {
        isValid: false,
        message: `Order not found with code: ${orderCode}`
      }
    }

    // Check if order is in PENDING_PAYMENT status
    if (order.status !== 'PENDING_PAYMENT') {
      return {
        isValid: false,
        message: `Order is not in PENDING_PAYMENT status. Current status: ${order.status}`
      }
    }

    // Verify amount matches
    if (Math.abs(order.amount - amount) > 0.01) {
      return {
        isValid: false,
        message: `Amount mismatch. Expected: ${order.amount}, Received: ${amount}`
      }
    }

    // Check if transaction ID is unique
    const existingTransaction = await paymentLogRepository.findOne({
      where: { transaction_id: transactionId }
    })

    if (existingTransaction) {
      return {
        isValid: false,
        message: `Transaction ID already exists: ${transactionId}`
      }
    }

    return {
      isValid: true,
      order
    }
  }

  /**
   * Update order status to PAID and create payment log
   * Uses database transaction for atomicity
   */
  private async updateOrderStatus(order: OrderEntity, webhookData: IPayOSWebhookData): Promise<IProcessWebhookResult> {
    const queryRunner = AppDataSource.createQueryRunner()
    await queryRunner.connect()
    await queryRunner.startTransaction()

    try {
      // Update order status to PAID
      order.status = 'PAID'
      order.payment_time = new Date()
      await queryRunner.manager.save(OrderEntity, order)

      // Create payment log
      const paymentLog = queryRunner.manager.create(PaymentLogEntity, {
        order_id: order.id,
        status: 'PAID',
        transaction_id: webhookData.reference,
        bank_code: webhookData.counterAccountBankId || 'UNKNOWN',
        amount: webhookData.amount,
        sender_amount: webhookData.amount,
        webhook_receive_time: new Date(),
        webhook_payload: JSON.stringify(webhookData)
      })

      await queryRunner.manager.save(PaymentLogEntity, paymentLog)

      // Commit transaction
      await queryRunner.commitTransaction()

      console.log('[Payment Processor] Payment processed successfully', {
        orderId: order.id,
        orderCode: order.order_code,
        transactionId: webhookData.reference,
        amount: webhookData.amount
      })

      return {
        success: true,
        message: 'Payment processed successfully',
        orderId: order.id
      }
    } catch (error) {
      // Rollback transaction on error
      await queryRunner.rollbackTransaction()

      console.error('[Payment Processor] Transaction failed, rolled back', {
        orderId: order.id,
        error: error instanceof Error ? error.message : 'Unknown error'
      })

      return {
        success: false,
        message: 'Failed to update order status'
      }
    } finally {
      await queryRunner.release()
    }
  }
}
