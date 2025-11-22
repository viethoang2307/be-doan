# Bank Account API Documentation

## Overview

API để quản lý tài khoản ngân hàng của người dùng. Người dùng có thể lưu nhiều tài khoản ngân hàng và đặt một tài khoản làm mặc định để rút tiền nhanh hơn.

## Features

- ✅ Lưu nhiều tài khoản ngân hàng
- ✅ Đặt tài khoản mặc định
- ✅ Cập nhật thông tin tài khoản
- ✅ Xóa tài khoản
- ✅ Validation đầy đủ
- ✅ Transaction safety

## API Endpoints

### 1. Create Wallet

**POST** `/api/wallet/create`

Tạo ví cho người dùng (tự động tạo nếu chưa có).

**Authentication:** Required

**Response:**

```json
{
  "data": {
    "id": 1,
    "balance": 0,
    "availableBalance": 0,
    "pendingBalance": 0,
    "createdAt": "2024-01-01T10:00:00Z"
  },
  "message": "Wallet created successfully"
}
```

**Example:**

```bash
curl -X POST http://localhost:8080/api/wallet/create \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

### 2. Get All Bank Accounts

**GET** `/api/wallet/bank-accounts`

Lấy danh sách tất cả tài khoản ngân hàng đã lưu.

**Authentication:** Required

**Response:**

```json
{
  "data": [
    {
      "id": 1,
      "user_id": 1,
      "bank_name": "Vietcombank",
      "bank_code": "VCB",
      "account_number": "1234567890",
      "account_holder": "NGUYEN VAN A",
      "is_default": true,
      "created_at": "2024-01-01T10:00:00Z",
      "updated_at": "2024-01-01T10:00:00Z"
    },
    {
      "id": 2,
      "user_id": 1,
      "bank_name": "Techcombank",
      "bank_code": "TCB",
      "account_number": "9876543210",
      "account_holder": "NGUYEN VAN A",
      "is_default": false,
      "created_at": "2024-01-02T10:00:00Z",
      "updated_at": "2024-01-02T10:00:00Z"
    }
  ],
  "message": "Bank accounts retrieved successfully"
}
```

**Notes:**

- Accounts are sorted by `is_default` DESC, then `created_at` DESC
- Default account appears first

**Example:**

```bash
curl -X GET http://localhost:8080/api/wallet/bank-accounts \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

### 3. Add New Bank Account

**POST** `/api/wallet/bank-accounts`

Thêm tài khoản ngân hàng mới.

**Authentication:** Required

**Request Body:**

```json
{
  "bankName": "Vietcombank",
  "bankCode": "VCB",
  "accountNumber": "1234567890",
  "accountHolder": "NGUYEN VAN A",
  "isDefault": true
}
```

**Fields:**

- `bankName` (required): Tên ngân hàng
- `bankCode` (required): Mã ngân hàng (phải trong danh sách supported banks)
- `accountNumber` (required): Số tài khoản (tối thiểu 6 ký tự)
- `accountHolder` (required): Tên chủ tài khoản (tối thiểu 3 ký tự, tự động uppercase)
- `isDefault` (optional): Đặt làm tài khoản mặc định (default: true nếu là tài khoản đầu tiên)

**Response:**

```json
{
  "data": {
    "id": 1,
    "user_id": 1,
    "bank_name": "Vietcombank",
    "bank_code": "VCB",
    "account_number": "1234567890",
    "account_holder": "NGUYEN VAN A",
    "is_default": true,
    "created_at": "2024-01-01T10:00:00Z",
    "updated_at": "2024-01-01T10:00:00Z"
  },
  "message": "Bank account added successfully"
}
```

**Validation Errors:**

```json
// Mã ngân hàng không hợp lệ
{ "message": "Mã ngân hàng không hợp lệ" }

// Số tài khoản không hợp lệ
{ "message": "Số tài khoản ngân hàng không hợp lệ (tối thiểu 6 ký tự)" }

// Tên chủ tài khoản không hợp lệ
{ "message": "Tên chủ tài khoản không hợp lệ (tối thiểu 3 ký tự)" }

// Tài khoản đã tồn tại
{ "message": "Tài khoản ngân hàng này đã được thêm trước đó" }
```

**Example:**

```bash
curl -X POST http://localhost:8080/api/wallet/bank-accounts \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "bankName": "Vietcombank",
    "bankCode": "VCB",
    "accountNumber": "1234567890",
    "accountHolder": "NGUYEN VAN A",
    "isDefault": true
  }'
```

**Notes:**

- Nếu `isDefault` là `true`, tất cả tài khoản khác sẽ được set `is_default = false`
- Nếu đây là tài khoản đầu tiên, tự động set làm default
- `accountHolder` tự động chuyển thành UPPERCASE

---

### 4. Update Bank Account

**PUT** `/api/wallet/bank-accounts/:accountId`

Cập nhật thông tin tài khoản ngân hàng.

**Authentication:** Required

**URL Parameters:**

- `accountId`: ID của tài khoản ngân hàng

**Request Body:**

```json
{
  "bankName": "Vietcombank - Chi nhánh HCM",
  "accountHolder": "NGUYEN VAN B",
  "isDefault": true
}
```

**Fields (all optional):**

- `bankName`: Tên ngân hàng mới
- `accountHolder`: Tên chủ tài khoản mới (tự động uppercase)
- `isDefault`: Đặt làm tài khoản mặc định

**Response:**

```json
{
  "data": {
    "id": 1,
    "user_id": 1,
    "bank_name": "Vietcombank - Chi nhánh HCM",
    "bank_code": "VCB",
    "account_number": "1234567890",
    "account_holder": "NGUYEN VAN B",
    "is_default": true,
    "created_at": "2024-01-01T10:00:00Z",
    "updated_at": "2024-01-01T11:00:00Z"
  },
  "message": "Bank account updated successfully"
}
```

**Errors:**

```json
// Tài khoản không tồn tại
{ "message": "Tài khoản ngân hàng không tồn tại" }
```

**Example:**

```bash
curl -X PUT http://localhost:8080/api/wallet/bank-accounts/1 \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "bankName": "Vietcombank - Chi nhánh HCM",
    "isDefault": true
  }'
```

**Notes:**

- Không thể thay đổi `bankCode` và `accountNumber` (để đảm bảo tính toàn vẹn)
- Nếu muốn thay đổi số tài khoản, phải xóa và tạo mới

---

### 5. Delete Bank Account

**DELETE** `/api/wallet/bank-accounts/:accountId`

Xóa tài khoản ngân hàng.

**Authentication:** Required

**URL Parameters:**

- `accountId`: ID của tài khoản ngân hàng

**Response:**

```json
{
  "data": {
    "deleted": true
  },
  "message": "Bank account deleted successfully"
}
```

**Errors:**

```json
// Tài khoản không tồn tại
{ "message": "Tài khoản ngân hàng không tồn tại" }
```

**Example:**

```bash
curl -X DELETE http://localhost:8080/api/wallet/bank-accounts/1 \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Notes:**

- Nếu xóa tài khoản mặc định, tài khoản được tạo gần nhất sẽ tự động trở thành mặc định
- Có thể xóa tất cả tài khoản (không bắt buộc phải có tài khoản)

---

### 6. Set Default Bank Account

**POST** `/api/wallet/bank-accounts/:accountId/set-default`

Đặt tài khoản làm mặc định.

**Authentication:** Required

**URL Parameters:**

- `accountId`: ID của tài khoản ngân hàng

**Response:**

```json
{
  "data": {
    "id": 2,
    "user_id": 1,
    "bank_name": "Techcombank",
    "bank_code": "TCB",
    "account_number": "9876543210",
    "account_holder": "NGUYEN VAN A",
    "is_default": true,
    "created_at": "2024-01-02T10:00:00Z",
    "updated_at": "2024-01-02T11:00:00Z"
  },
  "message": "Default bank account set successfully"
}
```

**Errors:**

```json
// Tài khoản không tồn tại
{ "message": "Tài khoản ngân hàng không tồn tại" }
```

**Example:**

```bash
curl -X POST http://localhost:8080/api/wallet/bank-accounts/2/set-default \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Notes:**

- Tất cả tài khoản khác sẽ được set `is_default = false`
- Nếu tài khoản đã là default, không có thay đổi

---

## Integration with Withdrawal

Khi rút tiền, người dùng có thể:

### Option 1: Sử dụng tài khoản đã lưu

```bash
# Get default bank account
GET /api/wallet/bank-accounts
# Use the default account (is_default: true)

# Request withdrawal with saved account
POST /api/wallet/withdraw
{
  "amount": 500000,
  "bankName": "Vietcombank",
  "bankCode": "VCB",
  "accountNumber": "1234567890",
  "accountHolder": "NGUYEN VAN A"
}
```

### Option 2: Nhập thông tin mới

```bash
# Request withdrawal with new account info
POST /api/wallet/withdraw
{
  "amount": 500000,
  "bankName": "MB Bank",
  "bankCode": "MB",
  "accountNumber": "5555555555",
  "accountHolder": "NGUYEN VAN A"
}

# Optionally save for future use
POST /api/wallet/bank-accounts
{
  "bankName": "MB Bank",
  "bankCode": "MB",
  "accountNumber": "5555555555",
  "accountHolder": "NGUYEN VAN A",
  "isDefault": false
}
```

---

## Frontend Integration Example

### React Component Example

```typescript
import { useState, useEffect } from 'react'

interface BankAccount {
  id: number
  bank_name: string
  bank_code: string
  account_number: string
  account_holder: string
  is_default: boolean
}

function BankAccountManager() {
  const [accounts, setAccounts] = useState<BankAccount[]>([])
  const [loading, setLoading] = useState(false)

  // Load bank accounts
  useEffect(() => {
    loadBankAccounts()
  }, [])

  const loadBankAccounts = async () => {
    try {
      const response = await fetch('/api/wallet/bank-accounts', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })
      const data = await response.json()
      setAccounts(data.data)
    } catch (error) {
      console.error('Failed to load bank accounts:', error)
    }
  }

  // Add new bank account
  const addBankAccount = async (formData: any) => {
    try {
      setLoading(true)
      const response = await fetch('/api/wallet/bank-accounts', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      })

      if (response.ok) {
        alert('Thêm tài khoản thành công!')
        loadBankAccounts()
      } else {
        const error = await response.json()
        alert(error.message)
      }
    } catch (error) {
      alert('Có lỗi xảy ra')
    } finally {
      setLoading(false)
    }
  }

  // Set default account
  const setDefaultAccount = async (accountId: number) => {
    try {
      const response = await fetch(`/api/wallet/bank-accounts/${accountId}/set-default`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      if (response.ok) {
        loadBankAccounts()
      }
    } catch (error) {
      console.error('Failed to set default:', error)
    }
  }

  // Delete account
  const deleteAccount = async (accountId: number) => {
    if (!confirm('Bạn có chắc muốn xóa tài khoản này?')) return

    try {
      const response = await fetch(`/api/wallet/bank-accounts/${accountId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      if (response.ok) {
        alert('Xóa tài khoản thành công!')
        loadBankAccounts()
      }
    } catch (error) {
      alert('Có lỗi xảy ra')
    }
  }

  return (
    <div>
      <h2>Tài khoản ngân hàng</h2>

      {/* List accounts */}
      {accounts.map(account => (
        <div key={account.id} className="account-card">
          <div>
            <strong>{account.bank_name}</strong>
            {account.is_default && <span className="badge">Mặc định</span>}
          </div>
          <div>Số TK: {account.account_number}</div>
          <div>Chủ TK: {account.account_holder}</div>
          <div>
            {!account.is_default && (
              <button onClick={() => setDefaultAccount(account.id)}>
                Đặt làm mặc định
              </button>
            )}
            <button onClick={() => deleteAccount(account.id)}>Xóa</button>
          </div>
        </div>
      ))}

      {/* Add new account form */}
      <button onClick={() => showAddForm()}>+ Thêm tài khoản</button>
    </div>
  )
}
```

---

## Database Schema

### Table: bank_accounts

```sql
CREATE TABLE bank_accounts (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  bank_name VARCHAR(80) NOT NULL,
  bank_code VARCHAR(50) NOT NULL,
  account_number VARCHAR(190) NOT NULL,
  account_holder VARCHAR(120) NOT NULL,
  is_default BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  UNIQUE KEY unique_account (user_id, bank_code, account_number)
);
```

**Indexes:**

- Primary key on `id`
- Foreign key on `user_id`
- Unique constraint on `(user_id, bank_code, account_number)` - prevent duplicate accounts

---

## Security Considerations

### 1. Authorization

- Users can only access their own bank accounts
- All endpoints require authentication

### 2. Data Validation

- Bank code must be in supported banks list
- Account number minimum 6 characters
- Account holder minimum 3 characters
- Prevent duplicate accounts

### 3. Transaction Safety

- All operations use database transactions
- Automatic rollback on errors
- Consistent default account management

### 4. Data Privacy

- Bank account data is sensitive
- Consider encrypting account numbers in database
- Mask account numbers in logs

---

## Testing

### Test Case 1: Add First Bank Account

```bash
# Should automatically set as default
POST /api/wallet/bank-accounts
{
  "bankName": "Vietcombank",
  "bankCode": "VCB",
  "accountNumber": "1234567890",
  "accountHolder": "NGUYEN VAN A"
}

# Verify is_default = true
GET /api/wallet/bank-accounts
```

### Test Case 2: Add Second Bank Account

```bash
# Add second account
POST /api/wallet/bank-accounts
{
  "bankName": "Techcombank",
  "bankCode": "TCB",
  "accountNumber": "9876543210",
  "accountHolder": "NGUYEN VAN A",
  "isDefault": true
}

# Verify:
# - New account is_default = true
# - First account is_default = false
GET /api/wallet/bank-accounts
```

### Test Case 3: Delete Default Account

```bash
# Delete default account
DELETE /api/wallet/bank-accounts/1

# Verify:
# - Account deleted
# - Another account became default
GET /api/wallet/bank-accounts
```

### Test Case 4: Duplicate Account

```bash
# Add account
POST /api/wallet/bank-accounts
{ "bankCode": "VCB", "accountNumber": "1234567890", ... }

# Try to add same account again
POST /api/wallet/bank-accounts
{ "bankCode": "VCB", "accountNumber": "1234567890", ... }

# Should return error: "Tài khoản ngân hàng này đã được thêm trước đó"
```

---

## Troubleshooting

### Issue: Cannot add bank account

**Possible Causes:**

- Invalid bank code
- Account number too short
- Account already exists

**Solutions:**

- Check bank code is in supported banks list
- Ensure account number is at least 6 characters
- Check if account already exists

### Issue: Default account not updating

**Possible Causes:**

- Database transaction failed
- Multiple requests at same time

**Solutions:**

- Check application logs
- Verify database connection
- Retry the request

---

## Related Documentation

- `WALLET_WITHDRAWAL_README.md` - Withdrawal system documentation
- `WITHDRAWAL_SYSTEM.md` - Withdrawal validation rules
- `PAYOS_CALLBACK_SETUP.md` - PayOS integration

---

## Support

For issues or questions, check application logs and contact support.
