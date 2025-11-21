/**
 * Structured logger for PayOS integration
 * Provides consistent logging format for all PayOS-related operations
 */

export enum LogLevel {
  INFO = 'INFO',
  WARN = 'WARN',
  ERROR = 'ERROR'
}

export interface LogContext {
  [key: string]: any
}

class PayOSLogger {
  private formatLog(level: LogLevel, message: string, context?: LogContext): string {
    const timestamp = new Date().toISOString()
    const logEntry = {
      timestamp,
      level,
      service: 'PayOS',
      message,
      ...context
    }
    return JSON.stringify(logEntry)
  }

  public info(message: string, context?: LogContext): void {
    console.log(this.formatLog(LogLevel.INFO, message, context))
  }

  public warn(message: string, context?: LogContext): void {
    console.warn(this.formatLog(LogLevel.WARN, message, context))
  }

  public error(message: string, context?: LogContext): void {
    console.error(this.formatLog(LogLevel.ERROR, message, context))
  }

  /**
   * Log PayOS API call
   */
  public logApiCall(method: string, endpoint: string, context?: LogContext): void {
    this.info(`PayOS API Call: ${method}`, {
      endpoint,
      ...context
    })
  }

  /**
   * Log PayOS API response
   */
  public logApiResponse(method: string, success: boolean, context?: LogContext): void {
    if (success) {
      this.info(`PayOS API Success: ${method}`, context)
    } else {
      this.error(`PayOS API Failed: ${method}`, context)
    }
  }

  /**
   * Log webhook verification attempt
   */
  public logWebhookVerification(success: boolean, orderCode?: string, context?: LogContext): void {
    if (success) {
      this.info('Webhook signature verified', {
        orderCode,
        ...context
      })
    } else {
      this.warn('Webhook signature verification failed', {
        orderCode,
        ...context
      })
    }
  }

  /**
   * Log payment processing
   */
  public logPaymentProcessing(
    stage: 'started' | 'completed' | 'failed',
    orderCode: string,
    context?: LogContext
  ): void {
    const message = `Payment processing ${stage}`

    if (stage === 'failed') {
      this.error(message, { orderCode, ...context })
    } else {
      this.info(message, { orderCode, ...context })
    }
  }

  /**
   * Log security event
   */
  public logSecurityEvent(event: string, context?: LogContext): void {
    this.warn(`Security Event: ${event}`, {
      ...context,
      securityAlert: true
    })
  }
}

export const payosLogger = new PayOSLogger()
