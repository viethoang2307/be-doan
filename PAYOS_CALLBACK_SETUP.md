# PayOS Callback Setup Guide

## Overview

Hệ thống rút tiền tự động cần nhận callback từ PayOS để cập nhật trạng thái giao dịch. Tài liệu này hướng dẫn cách cấu hình callback URL trong PayOS dashboard.

## Prerequisites

- Tài khoản PayOS đã được kích hoạt
- Domain hoặc server có thể truy cập công khai từ internet
- SSL certificate (HTTPS) - PayOS yêu cầu callback URL phải dùng HTTPS

## Step 1: Configure Environment Variables

Thêm vào file `.env`:

```env
# PayOS Payout Callback URL
# Replace 'yourdomain.com' with your actual domain
PAYOS_PAYOUT_CALLBACK_URL=https://yourdomain.com/api/wallet/payout/callback
```

**Important Notes:**

- URL phải sử dụng HTTPS (không phải HTTP)
- URL phải có thể truy cập công khai từ internet
- Không được có authentication middleware trên endpoint này

## Step 2: Verify Callback Endpoint

Test endpoint locally trước khi deploy:

```bash
# Test với curl
curl -X POST http://localhost:8080/api/wallet/payout/callback \
  -H "Content-Type: application/json" \
  -d '{
    "id": "TEST123",
    "status": "SUCCESS"
  }'

# Expected response:
# {
#   "success": true,
#   "message": "Callback processed successfully"
# }
```

## Step 3: Deploy to Production

1. Deploy application lên server production
2. Verify endpoint có thể truy cập từ internet:

```bash
curl -X POST https://yourdomain.com/api/wallet/payout/callback \
  -H "Content-Type: application/json" \
  -d '{
    "id": "TEST123",
    "status": "SUCCESS"
  }'
```

## Step 4: Configure PayOS Dashboard

1. **Login vào PayOS Dashboard**
   - Truy cập: https://payos.vn
   - Đăng nhập với tài khoản của bạn

2. **Navigate to Webhook Settings**
   - Click vào menu "Settings" hoặc "Cài đặt"
   - Chọn "Webhooks" hoặc "Webhook Configuration"

3. **Add Payout Callback URL**
   - Tìm section "Payout Callback" hoặc "Rút tiền Callback"
   - Nhập URL: `https://yourdomain.com/api/wallet/payout/callback`
   - Click "Save" hoặc "Lưu"

4. **Test Webhook**
   - PayOS dashboard thường có nút "Test Webhook"
   - Click để gửi test callback
   - Verify trong logs của application có nhận được callback

## Step 5: Verify Configuration

### Check Application Logs

Khi PayOS gửi callback, bạn sẽ thấy logs như sau:

```
[Payout Callback] Received: { id: 'PAYOUT123', status: 'SUCCESS', timestamp: '2024-...' }
[Payout] Withdrawal completed successfully: { withdrawalId: 1, userId: 2, amount: 500000, ... }
```

### Test Real Withdrawal

1. Tạo withdrawal request từ frontend hoặc API
2. Check logs để verify:
   - Withdrawal được tạo với status PENDING
   - PayOS payout API được gọi
   - Status update thành PROCESSING
   - Callback được nhận từ PayOS
   - Status update thành SUCCESS hoặc FAILED
   - Balance được cập nhật đúng

## Troubleshooting

### Issue 1: Callback không được nhận

**Possible Causes:**

- URL không thể truy cập từ internet
- Firewall block incoming requests
- SSL certificate không hợp lệ
- URL sai trong PayOS dashboard

**Solutions:**

- Test URL từ external service (e.g., https://reqbin.com/)
- Check firewall rules
- Verify SSL certificate
- Double-check URL trong PayOS dashboard

### Issue 2: Callback trả về 400 Bad Request

**Possible Causes:**

- Callback data không đúng format
- Missing required fields (id, status)

**Solutions:**

- Check logs để xem error message
- Verify PayOS đang gửi đúng format
- Contact PayOS support nếu format không match

### Issue 3: Callback trả về 500 Internal Server Error

**Possible Causes:**

- Database connection error
- Withdrawal not found
- Balance calculation error

**Solutions:**

- Check application logs để xem error details
- Verify database connection
- Check withdrawal record exists với payos_transaction_id

## Callback Data Format

PayOS sẽ gửi POST request với format sau:

```json
{
  "id": "PAYOUT123", // PayOS transaction ID
  "status": "SUCCESS", // SUCCESS, FAILED, or PROCESSING
  "amount": 500000, // Amount in VND
  "bankCode": "VCB", // Bank code
  "accountNumber": "1234567890", // Account number
  "failureReason": "Invalid account", // Only present if status is FAILED
  "completedAt": "2024-01-01T10:00:00Z" // Completion timestamp
}
```

## Security Considerations

### 1. Validate Callback Source

Nếu PayOS cung cấp signature hoặc secret key để verify callback:

```typescript
// Add to handlePayoutCallback in WalletController
const signature = req.headers['x-payos-signature']
if (!verifyPayOSSignature(req.body, signature)) {
  return res.status(401).json({ success: false, message: 'Invalid signature' })
}
```

### 2. Rate Limiting

Thêm rate limiting cho callback endpoint để prevent abuse:

```typescript
import rateLimit from 'express-rate-limit'

const callbackLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 100 // max 100 requests per minute
})

router.post('/api/wallet/payout/callback', callbackLimiter, walletController.handlePayoutCallback)
```

### 3. IP Whitelist

Nếu PayOS cung cấp danh sách IP addresses, thêm middleware để chỉ accept requests từ PayOS IPs:

```typescript
const payosIPs = ['1.2.3.4', '5.6.7.8'] // Get from PayOS

const verifyPayOSIP = (req, res, next) => {
  const clientIP = req.ip || req.connection.remoteAddress
  if (!payosIPs.includes(clientIP)) {
    return res.status(403).json({ success: false, message: 'Forbidden' })
  }
  next()
}

router.post('/api/wallet/payout/callback', verifyPayOSIP, walletController.handlePayoutCallback)
```

## Testing in Development

### Using ngrok for Local Testing

Nếu muốn test callback trong môi trường local:

1. Install ngrok: https://ngrok.com/
2. Start ngrok tunnel:
   ```bash
   ngrok http 8080
   ```
3. Copy HTTPS URL (e.g., `https://abc123.ngrok.io`)
4. Update PayOS dashboard với URL: `https://abc123.ngrok.io/api/wallet/payout/callback`
5. Test withdrawal flow

### Manual Callback Testing

Gửi manual callback để test:

```bash
curl -X POST http://localhost:8080/api/wallet/payout/callback \
  -H "Content-Type: application/json" \
  -d '{
    "id": "PAYOUT_TEST_123",
    "status": "SUCCESS",
    "amount": 500000,
    "bankCode": "VCB",
    "accountNumber": "1234567890",
    "completedAt": "2024-01-01T10:00:00Z"
  }'
```

## Support

Nếu gặp vấn đề:

1. Check application logs
2. Check PayOS dashboard logs
3. Contact PayOS support: support@payos.vn
4. Check PayOS documentation: https://docs.payos.vn

## Checklist

- [ ] Environment variable `PAYOS_PAYOUT_CALLBACK_URL` đã được set
- [ ] Callback endpoint có thể truy cập từ internet
- [ ] SSL certificate hợp lệ (HTTPS)
- [ ] URL đã được configure trong PayOS dashboard
- [ ] Test callback thành công
- [ ] Logs hiển thị callback được nhận và xử lý
- [ ] Real withdrawal flow hoạt động end-to-end
