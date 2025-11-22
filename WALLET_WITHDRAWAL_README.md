# Wallet Withdrawal System - Complete Documentation

## Overview

Hệ thống rút tiền tự động cho phép người dùng rút tiền từ ví điện tử về tài khoản ngân hàng thông qua PayOS Payout API. Hệ thống tự động xử lý toàn bộ luồng từ yêu cầu rút tiền đến cập nhật số dư sau khi PayOS xác nhận giao dịch.

## Features

- ✅ **Automatic Payout Processing**: Tự động gọi PayOS API khi user yêu cầu rút tiền
- ✅ **Real-time Balance Updates**: Cập nhật số dư ngay lập tức qua PayOS callback
- ✅ **Transaction Safety**: Sử dụng database transactions để đảm bảo tính toàn vẹn dữ liệu
- ✅ **Comprehensive Validation**: 9 bước kiểm tra trước khi cho phép rút tiền
- ✅ **Error Recovery**: Tự động hoàn tiền khi giao dịch thất bại
- ✅ **Idempotency**: Xử lý duplicate callbacks an toàn
- ✅ **Detailed Logging**: Log đầy đủ cho monitoring và debugging

## Architecture

```
┌─────────────┐
│   User      │
└──────┬──────┘
       │ POST /api/wallet/withdraw
       ↓
┌─────────────────────┐
│ WalletController    │
└──────┬──────────────┘
       │
       ↓
┌─────────────────────┐      ┌──────────────────┐
│  WalletService      │─────→│  PayoutService   │
└──────┬──────────────┘      └────────┬─────────┘
       │                              │
       │ Transaction:                 │
       │ - Deduct available_balance   │
       │ - Add pending_balance        │
       │ - Create withdrawal (PENDING)│
       │                              ↓
       │                     ┌──────────────────┐
       │                     │ PayOSClient      │
       │                     │ Service          │
       │                     └────────┬─────────┘
       │                              │
       ↓                              ↓
┌─────────────────────┐      ┌──────────────────┐
│  Database           │      │  PayOS API       │
│  - wallets          │      │  (External)      │
│  - withdrawals      │      └────────┬─────────┘
└─────────────────────┘               │
       ↑                              │ Callback
       │                              ↓
       │                     ┌──────────────────┐
       └─────────────────────│ WalletController │
                            │ /payout/callback │
                            └──────────────────┘
```

## Withdrawal Flow

### 1. User Request (PENDING)

```
User submits withdrawal request
  ↓
Validate:
  - Amount (min: 50k, max: 50M)
  - Available balance
  - Daily limit (100M)
  - Bank information
  ↓
Transaction:
  - available_balance -= amount
  - pending_balance += amount
  - Create withdrawal (status: PENDING)
  ↓
Return response to user
```

### 2. Automatic Payout (PROCESSING)

```
Background process (setImmediate):
  ↓
Call PayOS Payout API
  ↓
If SUCCESS:
  - Update status = PROCESSING
  - Save PayOS transaction ID
  - Wait for callback
  ↓
If FAILED:
  - Update status = FAILED
  - Refund money to available_balance
```

### 3. PayOS Callback (SUCCESS/FAILED)

```
PayOS sends callback
  ↓
Validate callback data
  ↓
If status = SUCCESS:
  Transaction:
    - pending_balance -= amount
    - balance -= amount
    - Update status = SUCCESS
  ↓
If status = FAILED:
  Transaction:
    - available_balance += amount (refund)
    - pending_balance -= amount
    - Update status = FAILED
```

## Balance Management

### Balance Types

- **balance**: Tổng số dư = available_balance + pending_balance
- **available_balance**: Số dư có thể rút ngay
- **pending_balance**: Số dư đang chờ xử lý (đã yêu cầu rút nhưng chưa hoàn tất)

### Balance Flow Example

**Initial State:**

```
balance: 1,000,000
available_balance: 1,000,000
pending_balance: 0
```

**After Withdrawal Request (500,000):**

```
balance: 1,000,000 (unchanged)
available_balance: 500,000 (decreased)
pending_balance: 500,000 (increased)
```

**After Payout SUCCESS:**

```
balance: 500,000 (decreased)
available_balance: 500,000 (unchanged)
pending_balance: 0 (decreased)
```

**After Payout FAILED:**

```
balance: 1,000,000 (unchanged)
available_balance: 1,000,000 (refunded)
pending_balance: 0 (decreased)
```

## API Endpoints

### 1. GET /api/wallet/balance

Get current wallet balance

**Authentication:** Required

**Response:**

```json
{
  "data": {
    "balance": 1000000,
    "availableBalance": 800000,
    "pendingBalance": 200000
  }
}
```

### 2. GET /api/wallet/config

Get withdrawal configuration (limits, fees, supported banks)

**Authentication:** Not required

**Response:**

```json
{
  "data": {
    "minAmount": 50000,
    "maxAmount": 50000000,
    "dailyLimit": 100000000,
    "feePercentage": 0,
    "feeFixed": 0,
    "processingTime": "1-3 ngày làm việc",
    "supportedBanks": [
      { "code": "VCB", "name": "Vietcombank" },
      { "code": "TCB", "name": "Techcombank" }
    ]
  }
}
```

### 3. POST /api/wallet/withdraw

Request withdrawal

**Authentication:** Required

**Request:**

```json
{
  "amount": 500000,
  "bankName": "Vietcombank",
  "bankCode": "VCB",
  "accountNumber": "1234567890",
  "accountHolder": "NGUYEN VAN A",
  "note": "Optional note"
}
```

**Response:**

```json
{
  "data": {
    "id": 1,
    "amount": 500000,
    "status": "PENDING",
    "bankCode": "VCB",
    "accountNumber": "1234567890",
    "createdAt": "2024-01-01T10:00:00Z"
  },
  "message": "Withdrawal request submitted successfully"
}
```

### 4. GET /api/wallet/withdrawals

Get withdrawal history with pagination

**Authentication:** Required

**Query Parameters:**

- `page` (default: 1)
- `limit` (default: 10)

**Response:**

```json
{
  "data": [
    {
      "id": 1,
      "amount": 500000,
      "status": "SUCCESS",
      "bankName": "Vietcombank",
      "bankCode": "VCB",
      "accountNumber": "1234567890",
      "accountHolder": "NGUYEN VAN A",
      "createdAt": "2024-01-01T10:00:00Z",
      "processedAt": "2024-01-01T10:05:00Z"
    }
  ],
  "meta": {
    "totalItems": 10,
    "currentPage": 1,
    "itemsPerPage": 10
  }
}
```

### 5. POST /api/wallet/withdraw/cancel

Cancel pending withdrawal

**Authentication:** Required

**Request:**

```json
{
  "withdrawalId": 1
}
```

**Response:**

```json
{
  "data": {
    "cancelled": true
  },
  "message": "Withdrawal cancelled successfully"
}
```

### 6. POST /api/wallet/payout/callback

PayOS payout callback endpoint (webhook)

**Authentication:** Not required (public endpoint for PayOS)

**Request:**

```json
{
  "id": "PAYOUT123",
  "status": "SUCCESS",
  "failureReason": "Optional, only if FAILED"
}
```

**Response:**

```json
{
  "success": true,
  "message": "Callback processed successfully"
}
```

## Validation Rules

### Amount Validation

- **Minimum**: 50,000 VND
- **Maximum per transaction**: 50,000,000 VND
- **Daily limit**: 100,000,000 VND
- Must be greater than 0
- Must not exceed available balance

### Bank Information Validation

- **Bank code**: Must be in supported banks list (20 banks)
- **Account number**: Minimum 6 characters
- **Account holder**: Minimum 3 characters

### Daily Limit Calculation

Includes withdrawals with status:

- PENDING
- PROCESSING
- SUCCESS

Excludes withdrawals with status:

- FAILED
- CANCELLED

## Supported Banks

```
VCB  - Vietcombank
TCB  - Techcombank
MB   - MB Bank
VIB  - VIB
ACB  - ACB
VPB  - VPBank
TPB  - TPBank
STB  - Sacombank
HDB  - HDBank
BIDV - BIDV
AGR  - Agribank
OCB  - OCB
MSB  - MSB
NAB  - Nam A Bank
VAB  - VietA Bank
SCB  - SCB
SHB  - SHB
EIB  - Eximbank
SEA  - SeABank
CAKE - CAKE by VPBank
```

## Configuration

### Environment Variables

```env
# PayOS Configuration
PAYOS_CLIENT_ID=your_client_id
PAYOS_API_KEY=your_api_key
PAYOS_CHECKSUM_KEY=your_checksum_key
PAYOS_BASE_URL=https://api-merchant.payos.vn
PAYOS_SANDBOX_MODE=false

# Payout Callback URL (must be publicly accessible)
PAYOS_PAYOUT_CALLBACK_URL=https://yourdomain.com/api/wallet/payout/callback
```

### Withdrawal Limits

Edit `src/module/wallet/config/withdrawal.config.ts`:

```typescript
export const WITHDRAWAL_CONFIG = {
  MIN_AMOUNT: 50000, // 50,000 VND
  MAX_AMOUNT: 50000000, // 50,000,000 VND
  DAILY_LIMIT: 100000000, // 100,000,000 VND
  FEE_PERCENTAGE: 0, // 0% fee
  FEE_FIXED: 0, // 0 VND fixed fee
  PROCESSING_TIME: '1-3 ngày làm việc'
}
```

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env` and fill in values:

```bash
cp .env.example .env
```

### 3. Run Database Migrations

```bash
npm run typeorm migration:run
```

### 4. Start Application

```bash
npm run dev
```

### 5. Configure PayOS Callback

Follow instructions in `PAYOS_CALLBACK_SETUP.md`

## Testing

See `WITHDRAWAL_TESTING_GUIDE.md` for comprehensive testing instructions.

Quick test:

```bash
# 1. Get balance
curl -X GET http://localhost:8080/api/wallet/balance \
  -H "Authorization: Bearer YOUR_TOKEN"

# 2. Request withdrawal
curl -X POST http://localhost:8080/api/wallet/withdraw \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 500000,
    "bankCode": "VCB",
    "accountNumber": "1234567890",
    "accountHolder": "NGUYEN VAN A"
  }'

# 3. Check withdrawal status
curl -X GET http://localhost:8080/api/wallet/withdrawals \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Monitoring

### Key Logs to Monitor

**Withdrawal Request:**

```
[Wallet] Withdrawal requested: { userId, amount, withdrawalId, bankCode, status }
```

**Payout Processing:**

```
[Wallet] Triggering automatic payout processing for withdrawal: {withdrawalId}
[PayOS] Creating payout: { amount, bankCode, accountNumber }
[PayOS] Payout response: { code, desc, transactionId, status }
[Payout] PayOS payout created: { withdrawalId, payosTransactionId, amount }
```

**Callback Received:**

```
[Payout Callback] Received: { id, status, timestamp }
[Payout] Withdrawal completed successfully: { withdrawalId, userId, amount, newBalance }
```

**Errors:**

```
[Payout] Failed to process payout: { withdrawalId, error }
[Payout] Error handling callback: { withdrawalId, payosTransactionId, status, error }
```

### Metrics to Track

- Total withdrawal requests per day
- Success rate (SUCCESS / total requests)
- Average processing time
- Failed withdrawal reasons
- Total amount withdrawn per day
- Number of refunds

## Troubleshooting

### Issue: Withdrawal stuck in PENDING

**Possible Causes:**

- PayOS API call failed
- Network error

**Solutions:**

- Check application logs for errors
- Verify PayOS credentials
- Check network connectivity
- Manually retry payout processing

### Issue: Callback not received

**Possible Causes:**

- Callback URL not configured in PayOS dashboard
- URL not publicly accessible
- Firewall blocking requests

**Solutions:**

- Verify callback URL in PayOS dashboard
- Test URL accessibility from external service
- Check firewall rules
- See `PAYOS_CALLBACK_SETUP.md` for detailed troubleshooting

### Issue: Balance not updated after callback

**Possible Causes:**

- Database transaction failed
- Callback data invalid
- Withdrawal already processed

**Solutions:**

- Check application logs for transaction errors
- Verify callback data format
- Check withdrawal status in database

## Security Considerations

### 1. Authentication

- All user endpoints require JWT authentication
- Callback endpoint is public (PayOS needs access)

### 2. Data Validation

- Validate all input data before processing
- Sanitize bank account information
- Use parameterized queries to prevent SQL injection

### 3. Transaction Safety

- All balance operations use database transactions
- Automatic rollback on errors
- Idempotent callback processing

### 4. Logging

- Mask sensitive data in logs (account numbers)
- Log all balance changes
- Log all errors with context

## Related Documentation

- `PAYOS_CALLBACK_SETUP.md` - PayOS callback configuration guide
- `WITHDRAWAL_TESTING_GUIDE.md` - Comprehensive testing guide
- `PAYOUT_INTEGRATION.md` - Technical integration details
- `TRANSACTION_SAFETY.md` - Database transaction safety
- `.env.example` - Environment variables template

## Support

For issues or questions:

1. Check application logs
2. Review troubleshooting section
3. Check PayOS documentation: https://docs.payos.vn
4. Contact PayOS support: support@payos.vn

## License

[Your License Here]
