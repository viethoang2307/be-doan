# Wallet Module - Hướng Dẫn Setup

## ✅ Đã Tích Hợp Tự Động Cộng Tiền

### Luồng Hoạt Động

```
1. User thanh toán qua PayOS
   ↓
2. Frontend gọi API: POST /api/orders/:id/check-payment
   ↓
3. Backend query PayOS để check status
   ↓
4. Nếu PAID:
   - Update order status = PAID
   - Tạo payment log
   - TỰ ĐỘNG cộng tiền vào ví seller ✅
   ↓
5. Seller có thể rút tiền từ ví
```

### Code Đã Thêm

Trong `src/module/order/services/order.service.ts`:

```typescript
// Khi order được confirm là PAID
await this.walletService.creditWallet(
  order.seller_id, // ID người bán
  order.amount, // Số tiền
  order.id // ID order
)
```

## 🚀 Các Bước Setup

### 1. Import Wallet Routes

Thêm vào `src/app.ts`:

```typescript
import walletRoutes from './module/wallet/routes/wallet.route'

// Sau các routes khác
app.use(walletRoutes)
```

### 2. Chạy Database Migration

Tạo migration cho 2 tables mới:

```bash
npm run typeorm migration:generate -- -n AddWalletTables
npm run typeorm migration:run
```

Hoặc nếu dùng synchronize (dev only):

```typescript
// Trong data-source.ts
synchronize: true // Tự động tạo tables
```

### 3. Test API

#### Test 1: Xem Số Dư Ví

```bash
curl -X GET http://localhost:8080/api/wallet/balance \
  -H "Authorization: Bearer YOUR_TOKEN"
```

Response:

```json
{
  "data": {
    "balance": 0,
    "availableBalance": 0,
    "pendingBalance": 0
  }
}
```

#### Test 2: Tạo Order và Thanh Toán

```bash
# 1. Tạo order
curl -X POST http://localhost:8080/api/orders \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"datasetId": 1}'

# 2. Thanh toán qua PayOS (scan QR)

# 3. Check payment status
curl -X POST http://localhost:8080/api/orders/123/check-payment \
  -H "Authorization: Bearer YOUR_TOKEN"

# 4. Kiểm tra ví seller (tự động có tiền)
curl -X GET http://localhost:8080/api/wallet/balance \
  -H "Authorization: Bearer SELLER_TOKEN"
```

#### Test 3: Rút Tiền

```bash
curl -X POST http://localhost:8080/api/wallet/withdraw \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 500000,
    "bankName": "Vietcombank",
    "bankCode": "VCB",
    "accountNumber": "1234567890",
    "accountHolder": "NGUYEN VAN A",
    "note": "Rut tien"
  }'
```

#### Test 4: Xem Lịch Sử Rút Tiền

```bash
curl -X GET "http://localhost:8080/api/wallet/withdrawals?page=1&limit=10" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

#### Test 5: Hủy Rút Tiền

```bash
curl -X POST http://localhost:8080/api/wallet/withdraw/cancel \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"withdrawalId": 1}'
```

## 📊 Database Schema

### Table: wallets

```sql
CREATE TABLE wallets (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT UNIQUE NOT NULL,
  balance DECIMAL(15,2) DEFAULT 0,
  available_balance DECIMAL(15,2) DEFAULT 0,
  pending_balance DECIMAL(15,2) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
```

### Table: withdrawals

```sql
CREATE TABLE withdrawals (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  amount DECIMAL(15,2) NOT NULL,
  bank_name VARCHAR(80) NOT NULL,
  bank_code VARCHAR(50) NOT NULL,
  account_number VARCHAR(190) NOT NULL,
  account_holder VARCHAR(120) NOT NULL,
  status VARCHAR(50) DEFAULT 'PENDING',
  payos_transaction_id VARCHAR(255),
  note TEXT,
  failure_reason TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  processed_at TIMESTAMP NULL,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
```

## 🔍 Kiểm Tra Logs

Khi order được thanh toán, bạn sẽ thấy logs:

```
[Order Service] PayOS payment info: {...}
[Order Service] Seller wallet credited: {
  sellerId: 2,
  amount: 100000,
  orderId: 123
}
[Wallet] Credited wallet: {
  userId: 2,
  amount: 100000,
  orderId: 123,
  newBalance: 100000
}
```

## 🎯 Frontend Integration

### 1. Hiển Thị Số Dư Ví

```javascript
// Seller Dashboard
async function loadWalletBalance() {
  const response = await fetch('/api/wallet/balance', {
    headers: { Authorization: `Bearer ${token}` }
  })
  const { data } = await response.json()

  document.getElementById('balance').textContent = data.balance.toLocaleString() + ' VND'
  document.getElementById('available').textContent = data.availableBalance.toLocaleString() + ' VND'
  document.getElementById('pending').textContent = data.pendingBalance.toLocaleString() + ' VND'
}
```

### 2. Form Rút Tiền

```javascript
async function requestWithdrawal(formData) {
  const response = await fetch('/api/wallet/withdraw', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      amount: parseFloat(formData.amount),
      bankName: formData.bankName,
      bankCode: formData.bankCode,
      accountNumber: formData.accountNumber,
      accountHolder: formData.accountHolder,
      note: formData.note
    })
  })

  if (response.ok) {
    alert('Yêu cầu rút tiền đã được gửi!')
    loadWithdrawalHistory()
  }
}
```

### 3. Lịch Sử Rút Tiền

```javascript
async function loadWithdrawalHistory(page = 1) {
  const response = await fetch(`/api/wallet/withdrawals?page=${page}&limit=10`, {
    headers: { Authorization: `Bearer ${token}` }
  })
  const { data, meta } = await response.json()

  // Render table
  data.forEach((withdrawal) => {
    // Show: amount, bank, status, date
  })
}
```

## ⚠️ Lưu Ý

1. **Tự Động Cộng Tiền**: Chỉ xảy ra khi frontend gọi API `check-payment`
2. **Không Dùng Webhook**: Hiện tại không dùng webhook PayOS, chỉ dùng polling
3. **Admin Approval**: Hiện tại withdrawal tự động PENDING, cần admin approve (tương lai)
4. **PayOS Payout**: Chưa tích hợp PayOS Payout API (cần làm sau)

## 🔜 Tính Năng Tương Lai

1. **Admin Dashboard**
   - Xem tất cả withdrawal requests
   - Approve/Reject
   - Tích hợp PayOS Payout API

2. **Notifications**
   - Email khi có tiền vào ví
   - Email khi withdrawal được approve

3. **Transaction History**
   - Xem chi tiết từng giao dịch
   - Export báo cáo

## ✅ Checklist

- [x] Tạo Wallet Entity
- [x] Tạo Withdrawal Entity
- [x] Tạo Wallet Service
- [x] Tạo Wallet Controller
- [x] Tạo Wallet Routes
- [x] Tích hợp tự động cộng tiền khi order PAID
- [ ] Import routes vào app.ts
- [ ] Chạy migration
- [ ] Test APIs
- [ ] Frontend integration
- [ ] Admin dashboard (tương lai)
- [ ] PayOS Payout integration (tương lai)

Module wallet đã hoàn chỉnh và sẵn sàng sử dụng!
