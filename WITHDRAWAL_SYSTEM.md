# Hệ Thống Rút Tiền - Chi Tiết Đầy Đủ

## ✅ Đã Hoàn Thành

### 1. Validation Đầy Đủ

#### ✅ Kiểm Tra Ví

- Tự động tạo ví nếu chưa có
- Kiểm tra số dư available_balance
- Không cho rút nếu số dư không đủ

#### ✅ Kiểm Tra Số Tiền

- **Tối thiểu**: 50,000 VND
- **Tối đa mỗi lần**: 50,000,000 VND (50 triệu)
- **Hạn mức ngày**: 100,000,000 VND (100 triệu)
- Phải lớn hơn 0

#### ✅ Kiểm Tra Ngân Hàng

- Mã ngân hàng phải hợp lệ (trong danh sách 20 ngân hàng)
- Số tài khoản tối thiểu 6 ký tự
- Tên chủ tài khoản tối thiểu 3 ký tự

#### ✅ Kiểm Tra Hạn Mức Ngày

- Tính tổng số tiền đã rút trong ngày
- Bao gồm: PENDING + PROCESSING + SUCCESS
- Không bao gồm: FAILED + CANCELLED

### 2. Danh Sách Ngân Hàng Hỗ Trợ

```
VCB - Vietcombank
TCB - Techcombank
MB - MB Bank
VIB - VIB
ACB - ACB
VPB - VPBank
TPB - TPBank
STB - Sacombank
HDB - HDBank
BIDV - BIDV
AGR - Agribank
OCB - OCB
MSB - MSB
NAB - Nam A Bank
VAB - VietA Bank
SCB - SCB
SHB - SHB
EIB - Eximbank
SEA - SeABank
CAKE - CAKE by VPBank
```

### 3. Cấu Hình Có Thể Thay Đổi

File: `src/module/wallet/config/withdrawal.config.ts`

```typescript
export const WITHDRAWAL_CONFIG = {
  MIN_AMOUNT: 50000, // Tối thiểu
  MAX_AMOUNT: 50000000, // Tối đa mỗi lần
  DAILY_LIMIT: 100000000, // Hạn mức ngày
  FEE_PERCENTAGE: 0, // Phí % (0 = miễn phí)
  FEE_FIXED: 0, // Phí cố định
  PROCESSING_TIME: '1-3 ngày làm việc'
}
```

## 📝 API Endpoints

### 1. GET /api/wallet/config

Lấy cấu hình rút tiền (không cần auth)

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
      // ...
    ]
  }
}
```

### 2. GET /api/wallet/balance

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

### 3. POST /api/wallet/withdraw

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

**Validation Errors:**

```json
// Số tiền quá nhỏ
{ "message": "Số tiền rút tối thiểu là 50,000 VND" }

// Số tiền quá lớn
{ "message": "Số tiền rút tối đa mỗi lần là 50,000,000 VND" }

// Số dư không đủ
{ "message": "Số dư không đủ. Số dư khả dụng: 100,000 VND" }

// Vượt hạn mức ngày
{ "message": "Vượt quá hạn mức rút tiền trong ngày. Hạn mức: 100,000,000 VND, Đã rút: 80,000,000 VND" }

// Ngân hàng không hợp lệ
{ "message": "Mã ngân hàng không hợp lệ" }

// Số tài khoản không hợp lệ
{ "message": "Số tài khoản ngân hàng không hợp lệ" }

// Tên chủ tài khoản không hợp lệ
{ "message": "Tên chủ tài khoản không hợp lệ" }
```

## 🔄 Luồng Rút Tiền

### Bước 1: Kiểm Tra Ví

```
User request withdrawal
  ↓
Check if wallet exists
  ↓
Auto-create wallet if not exists
  ↓
Get available_balance
```

### Bước 2: Validation

```
✅ amount > 0
✅ amount >= MIN_AMOUNT (50,000)
✅ amount <= MAX_AMOUNT (50,000,000)
✅ amount <= available_balance
✅ today_total + amount <= DAILY_LIMIT (100,000,000)
✅ bankCode is valid
✅ accountNumber length >= 6
✅ accountHolder length >= 3
```

### Bước 3: Transaction

```
BEGIN TRANSACTION
  ✅ Deduct from available_balance
  ✅ Add to pending_balance
  ✅ Create withdrawal record (status: PENDING)
COMMIT
```

### Bước 4: Admin Processing (Tương Lai)

```
Admin approve
  ↓
Call PayOS Payout API
  ↓
Update status: PROCESSING
  ↓
PayOS callback
  ↓
If SUCCESS:
  - Deduct from pending_balance
  - Deduct from balance
  - Update status: SUCCESS
If FAILED:
  - Add back to available_balance
  - Deduct from pending_balance
  - Update status: FAILED
```

## 💡 Frontend Integration

### 1. Load Config First

```javascript
// Load config when page loads
async function loadWithdrawalConfig() {
  const response = await fetch('/api/wallet/config')
  const { data } = await response.json()

  // Show limits to user
  document.getElementById('min-amount').textContent = data.minAmount.toLocaleString()
  document.getElementById('max-amount').textContent = data.maxAmount.toLocaleString()

  // Populate bank dropdown
  data.supportedBanks.forEach((bank) => {
    const option = document.createElement('option')
    option.value = bank.code
    option.textContent = bank.name
    bankSelect.appendChild(option)
  })
}
```

### 2. Validate Before Submit

```javascript
function validateWithdrawal(amount, config) {
  if (amount < config.minAmount) {
    return `Số tiền tối thiểu ${config.minAmount.toLocaleString()} VND`
  }
  if (amount > config.maxAmount) {
    return `Số tiền tối đa ${config.maxAmount.toLocaleString()} VND`
  }
  if (amount > availableBalance) {
    return 'Số dư không đủ'
  }
  return null // Valid
}
```

### 3. Submit Withdrawal

```javascript
async function submitWithdrawal(formData) {
  try {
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
        accountHolder: formData.accountHolder.toUpperCase(),
        note: formData.note
      })
    })

    if (response.ok) {
      alert('Yêu cầu rút tiền thành công!')
      loadBalance() // Refresh balance
      loadHistory() // Refresh history
    } else {
      const error = await response.json()
      alert(error.message)
    }
  } catch (error) {
    alert('Có lỗi xảy ra. Vui lòng thử lại.')
  }
}
```

## 🧪 Test Cases

### Test 1: Rút Tiền Hợp Lệ

```bash
POST /api/wallet/withdraw
{
  "amount": 500000,
  "bankCode": "VCB",
  "accountNumber": "1234567890",
  "accountHolder": "NGUYEN VAN A"
}

Expected: ✅ Success
- available_balance giảm 500,000
- pending_balance tăng 500,000
- Withdrawal record created
```

### Test 2: Số Tiền Quá Nhỏ

```bash
POST /api/wallet/withdraw
{ "amount": 10000 }

Expected: ❌ Error
"Số tiền rút tối thiểu là 50,000 VND"
```

### Test 3: Số Dư Không Đủ

```bash
# Available balance: 100,000
POST /api/wallet/withdraw
{ "amount": 200000 }

Expected: ❌ Error
"Số dư không đủ. Số dư khả dụng: 100,000 VND"
```

### Test 4: Vượt Hạn Mức Ngày

```bash
# Already withdrew 90,000,000 today
POST /api/wallet/withdraw
{ "amount": 20000000 }

Expected: ❌ Error
"Vượt quá hạn mức rút tiền trong ngày..."
```

### Test 5: Ngân Hàng Không Hợp Lệ

```bash
POST /api/wallet/withdraw
{ "bankCode": "INVALID" }

Expected: ❌ Error
"Mã ngân hàng không hợp lệ"
```

## 📊 Database Schema

### Table: wallets

```sql
balance = available_balance + pending_balance

available_balance: Có thể rút ngay
pending_balance: Đang chờ xử lý
```

### Table: withdrawals

```sql
status:
- PENDING: Chờ admin duyệt
- PROCESSING: Đang xử lý với PayOS
- SUCCESS: Thành công
- FAILED: Thất bại
- CANCELLED: Đã hủy
```

## ⚙️ Cấu Hình

### Thay Đổi Hạn Mức

Edit `src/module/wallet/config/withdrawal.config.ts`:

```typescript
MIN_AMOUNT: 100000,      // Tăng lên 100k
MAX_AMOUNT: 100000000,   // Tăng lên 100 triệu
DAILY_LIMIT: 200000000,  // Tăng lên 200 triệu
```

### Thêm Phí Rút Tiền

```typescript
FEE_PERCENTAGE: 1,  // 1% phí
FEE_FIXED: 5000,    // + 5,000 VND cố định
```

### Thêm Ngân Hàng Mới

```typescript
SUPPORTED_BANKS: [
  // ... existing banks
  { code: 'NEW', name: 'New Bank' }
]
```

## ✅ Checklist

- [x] Tự động tạo ví
- [x] Validate số tiền (min/max)
- [x] Validate số dư
- [x] Validate hạn mức ngày
- [x] Validate ngân hàng
- [x] Validate số tài khoản
- [x] Transaction safety
- [x] API lấy config
- [x] API rút tiền
- [x] Error messages tiếng Việt
- [ ] Admin approval (tương lai)
- [ ] PayOS Payout integration (tương lai)
- [ ] Email notifications (tương lai)

Hệ thống rút tiền đã hoàn chỉnh với validation đầy đủ!
