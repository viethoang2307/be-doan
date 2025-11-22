# Wallet Module - Hệ Thống Ví và Rút Tiền

## ✅ Đã Tạo Xong

### 1. Database Entities

#### WalletEntity (`wallets` table)

```typescript
- id: number (PK)
- user_id: number (unique)
- balance: decimal(15,2) - Tổng số dư
- available_balance: decimal(15,2) - Số dư có thể rút
- pending_balance: decimal(15,2) - Số dư đang chờ
- created_at: timestamp
- updated_at: timestamp
```

#### WithdrawalEntity (`withdrawals` table)

```typescript
- id: number (PK)
- user_id: number
- amount: decimal(15,2)
- bank_name: string
- bank_code: string
- account_number: string
- account_holder: string
- status: string (PENDING, PROCESSING, SUCCESS, FAILED, CANCELLED)
- payos_transaction_id: string (nullable)
- note: text (nullable)
- failure_reason: text (nullable)
- created_at: timestamp
- updated_at: timestamp
- processed_at: timestamp (nullable)
```

### 2. Repositories

- ✅ `walletRepository` - Quản lý ví
- ✅ `withdrawalRepository` - Quản lý yêu cầu rút tiền

### 3. Services

#### WalletService

- ✅ `getOrCreateWallet()` - Tạo ví tự động nếu chưa có
- ✅ `getWalletBalance()` - Xem số dư ví
- ✅ `creditWallet()` - Cộng tiền vào ví (khi order PAID)
- ✅ `requestWithdrawal()` - Yêu cầu rút tiền
- ✅ `getWithdrawalHistory()` - Xem lịch sử rút tiền
- ✅ `cancelWithdrawal()` - Hủy yêu cầu rút tiền (chỉ PENDING)

### 4. API Endpoints

#### GET /api/wallet/balance

Xem số dư ví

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

#### POST /api/wallet/withdraw

Yêu cầu rút tiền

**Request:**

```json
{
  "amount": 500000,
  "bankName": "Vietcombank",
  "bankCode": "VCB",
  "accountNumber": "1234567890",
  "accountHolder": "NGUYEN VAN A",
  "note": "Rút tiền"
}
```

**Response:**

```json
{
  "data": {
    "id": 1,
    "amount": 500000,
    "status": "PENDING"
  }
}
```

#### GET /api/wallet/withdrawals

Xem lịch sử rút tiền (có pagination)

**Query params:**

- `page`: số trang (default: 1)
- `limit`: số items/trang (default: 10)

#### POST /api/wallet/withdraw/cancel

Hủy yêu cầu rút tiền

**Request:**

```json
{
  "withdrawalId": 1
}
```

## 🔄 Luồng Hoạt Động

### 1. Khi Order Được Thanh Toán

```
Order PAID → creditWallet(sellerId, amount) → Cộng vào available_balance
```

### 2. Khi Seller Rút Tiền

```
1. Check available_balance >= amount
2. Trừ available_balance
3. Cộng pending_balance
4. Tạo withdrawal request (status: PENDING)
5. Admin xử lý → Gọi PayOS Payout API
6. Success: Trừ pending_balance, trừ balance
7. Failed: Hoàn lại available_balance
```

### 3. Khi Hủy Rút Tiền

```
1. Check status = PENDING
2. Trừ pending_balance
3. Cộng lại available_balance
4. Update status = CANCELLED
```

## 📊 Wallet Balance Logic

```
balance = available_balance + pending_balance

available_balance: Tiền có thể rút ngay
pending_balance: Tiền đang chờ xử lý rút
```

## 🔗 Tích Hợp Với Order Module

### Cần Thêm Vào Payment Processor

Khi order được thanh toán thành công, tự động cộng tiền vào ví seller:

```typescript
// Trong payment-processor.service.ts
// Sau khi update order status = PAID

import { WalletService } from '@/module/wallet/services/wallet.service'

// Inject WalletService
constructor(
  @inject(WalletService) private walletService: WalletService
) {}

// Trong updateOrderStatus method, sau khi commit transaction:
await this.walletService.creditWallet(
  order.seller_id,
  order.amount,
  order.id
)
```

### Cần Thêm Vào Order Service

Trong `checkAndUpdatePaymentStatus` method, sau khi update order = PAID:

```typescript
// Credit seller wallet
const { WalletService } = await import('@/module/wallet/services/wallet.service')
const walletService = container.resolve(WalletService)
await walletService.creditWallet(order.seller_id, order.amount, order.id)
```

## 🚀 Cách Sử Dụng

### 1. Chạy Migration

```bash
# Tạo migration cho wallet và withdrawal tables
npm run typeorm migration:generate -- -n AddWalletTables
npm run typeorm migration:run
```

### 2. Import Routes

Thêm vào `src/app.ts`:

```typescript
import walletRoutes from './module/wallet/routes/wallet.route'
app.use(walletRoutes)
```

### 3. Frontend Integration

#### Xem Số Dư

```javascript
const response = await fetch('/api/wallet/balance', {
  headers: { Authorization: `Bearer ${token}` }
})
const { balance, availableBalance, pendingBalance } = response.data
```

#### Rút Tiền

```javascript
const response = await fetch('/api/wallet/withdraw', {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    amount: 500000,
    bankName: 'Vietcombank',
    bankCode: 'VCB',
    accountNumber: '1234567890',
    accountHolder: 'NGUYEN VAN A'
  })
})
```

#### Xem Lịch Sử

```javascript
const response = await fetch('/api/wallet/withdrawals?page=1&limit=10', {
  headers: { Authorization: `Bearer ${token}` }
})
```

## 🔐 Security

- ✅ Tất cả endpoints yêu cầu authentication
- ✅ User chỉ xem được ví của mình
- ✅ Validate số dư trước khi rút
- ✅ Database transaction đảm bảo consistency
- ✅ Không thể rút quá số dư available

## 📝 TODO - Admin Features (Tương Lai)

1. **Admin Dashboard**
   - Xem tất cả withdrawal requests
   - Approve/Reject withdrawals
   - Gọi PayOS Payout API
   - Xem thống kê

2. **PayOS Payout Integration**
   - Tự động gọi PayOS Payout API khi admin approve
   - Xử lý callback từ PayOS
   - Update withdrawal status

3. **Notifications**
   - Email khi withdrawal được approve
   - Email khi withdrawal thành công/thất bại

## 🎯 Files Created

```
src/models/entity/
├── wallet.entity.ts ✅
└── withdrawal.entity.ts ✅

src/repository/
├── walletRepo/wallet.repository.ts ✅
└── withdrawalRepo/withdrawal.repository.ts ✅

src/module/wallet/
├── services/wallet.service.ts ✅
├── controllers/wallet.controller.ts ✅
└── routes/wallet.route.ts ✅
```

Module wallet đã hoàn chỉnh và sẵn sàng sử dụng!
