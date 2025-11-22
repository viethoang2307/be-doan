# Withdrawal System Testing Guide

## Overview

Tài liệu này hướng dẫn cách test hệ thống rút tiền tự động end-to-end.

## Prerequisites

- Application đang chạy (local hoặc production)
- Database đã được setup
- PayOS credentials đã được configure
- User account với số dư trong ví

## Test Scenarios

### Test 1: Successful Withdrawal Flow

**Objective:** Verify toàn bộ luồng rút tiền thành công

**Steps:**

1. **Check Initial Balance**

   ```bash
   curl -X GET http://localhost:8080/api/wallet/balance \
     -H "Authorization: Bearer YOUR_TOKEN"
   ```

   Expected Response:

   ```json
   {
     "data": {
       "balance": 1000000,
       "availableBalance": 1000000,
       "pendingBalance": 0
     }
   }
   ```

2. **Request Withdrawal**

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
       "note": "Test withdrawal"
     }'
   ```

   Expected Response:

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

3. **Check Balance After Request**

   ```bash
   curl -X GET http://localhost:8080/api/wallet/balance \
     -H "Authorization: Bearer YOUR_TOKEN"
   ```

   Expected Response:

   ```json
   {
     "data": {
       "balance": 1000000,
       "availableBalance": 500000,
       "pendingBalance": 500000
     }
   }
   ```

   **Verify:**
   - ✅ available_balance decreased by 500,000
   - ✅ pending_balance increased by 500,000
   - ✅ total balance unchanged

4. **Check Application Logs**

   Expected Logs:

   ```
   [Wallet] Withdrawal requested: { userId: 1, amount: 500000, withdrawalId: 1, bankCode: 'VCB', status: 'PENDING' }
   [Wallet] Triggering automatic payout processing for withdrawal: 1
   [PayOS] Creating payout: { amount: 500000, bankCode: 'VCB', accountNumber: '1234****', ... }
   [PayOS] Payout response: { code: '00', desc: 'Success', transactionId: 'PAYOUT123', status: 'PROCESSING' }
   [Payout] PayOS payout created: { withdrawalId: 1, payosTransactionId: 'PAYOUT123', amount: 500000 }
   ```

5. **Check Withdrawal Status**

   ```bash
   curl -X GET "http://localhost:8080/api/wallet/withdrawals?page=1&limit=10" \
     -H "Authorization: Bearer YOUR_TOKEN"
   ```

   Expected Response:

   ```json
   {
     "data": [
       {
         "id": 1,
         "amount": 500000,
         "status": "PROCESSING",
         "bankName": "Vietcombank",
         "bankCode": "VCB",
         "accountNumber": "1234567890",
         "accountHolder": "NGUYEN VAN A",
         "payosTransactionId": "PAYOUT123",
         "createdAt": "2024-01-01T10:00:00Z"
       }
     ]
   }
   ```

   **Verify:**
   - ✅ Status is PROCESSING
   - ✅ payosTransactionId is set

6. **Simulate PayOS Callback (SUCCESS)**

   ```bash
   curl -X POST http://localhost:8080/api/wallet/payout/callback \
     -H "Content-Type: application/json" \
     -d '{
       "id": "PAYOUT123",
       "status": "SUCCESS",
       "amount": 500000,
       "bankCode": "VCB",
       "accountNumber": "1234567890",
       "completedAt": "2024-01-01T10:05:00Z"
     }'
   ```

   Expected Response:

   ```json
   {
     "success": true,
     "message": "Callback processed successfully"
   }
   ```

7. **Check Logs After Callback**

   Expected Logs:

   ```
   [Payout Callback] Received: { id: 'PAYOUT123', status: 'SUCCESS', timestamp: '...' }
   [Payout] Withdrawal completed successfully: {
     withdrawalId: 1,
     userId: 1,
     amount: 500000,
     newBalance: 500000,
     newAvailableBalance: 500000,
     newPendingBalance: 0
   }
   [Payout Callback] Processed successfully: { id: 'PAYOUT123', status: 'SUCCESS' }
   ```

8. **Check Final Balance**

   ```bash
   curl -X GET http://localhost:8080/api/wallet/balance \
     -H "Authorization: Bearer YOUR_TOKEN"
   ```

   Expected Response:

   ```json
   {
     "data": {
       "balance": 500000,
       "availableBalance": 500000,
       "pendingBalance": 0
     }
   }
   ```

   **Verify:**
   - ✅ balance decreased by 500,000
   - ✅ available_balance unchanged from step 3
   - ✅ pending_balance is 0

9. **Check Final Withdrawal Status**

   ```bash
   curl -X GET "http://localhost:8080/api/wallet/withdrawals?page=1&limit=10" \
     -H "Authorization: Bearer YOUR_TOKEN"
   ```

   Expected Response:

   ```json
   {
     "data": [
       {
         "id": 1,
         "amount": 500000,
         "status": "SUCCESS",
         "processedAt": "2024-01-01T10:05:00Z"
       }
     ]
   }
   ```

   **Verify:**
   - ✅ Status is SUCCESS
   - ✅ processedAt is set

**Test Result:** ✅ PASS if all verifications succeed

---

### Test 2: Failed Withdrawal Flow

**Objective:** Verify money is refunded when payout fails

**Steps:**

1-5. Same as Test 1 (up to checking withdrawal status is PROCESSING)

6. **Simulate PayOS Callback (FAILED)**

   ```bash
   curl -X POST http://localhost:8080/api/wallet/payout/callback \
     -H "Content-Type: application/json" \
     -d '{
       "id": "PAYOUT123",
       "status": "FAILED",
       "failureReason": "Invalid bank account",
       "completedAt": "2024-01-01T10:05:00Z"
     }'
   ```

7. **Check Logs After Callback**

   Expected Logs:

   ```
   [Payout Callback] Received: { id: 'PAYOUT123', status: 'FAILED', timestamp: '...' }
   [Payout] Withdrawal failed, money refunded: {
     withdrawalId: 1,
     userId: 1,
     amount: 500000,
     reason: 'Invalid bank account',
     newBalance: 1000000,
     newAvailableBalance: 1000000,
     newPendingBalance: 0
   }
   ```

8. **Check Balance After Failed Callback**

   ```bash
   curl -X GET http://localhost:8080/api/wallet/balance \
     -H "Authorization: Bearer YOUR_TOKEN"
   ```

   Expected Response:

   ```json
   {
     "data": {
       "balance": 1000000,
       "availableBalance": 1000000,
       "pendingBalance": 0
     }
   }
   ```

   **Verify:**
   - ✅ balance back to original 1,000,000
   - ✅ available_balance back to original 1,000,000
   - ✅ pending_balance is 0
   - ✅ Money was refunded

9. **Check Withdrawal Status**

   ```bash
   curl -X GET "http://localhost:8080/api/wallet/withdrawals?page=1&limit=10" \
     -H "Authorization: Bearer YOUR_TOKEN"
   ```

   Expected Response:

   ```json
   {
     "data": [
       {
         "id": 1,
         "amount": 500000,
         "status": "FAILED",
         "failureReason": "Invalid bank account",
         "processedAt": "2024-01-01T10:05:00Z"
       }
     ]
   }
   ```

   **Verify:**
   - ✅ Status is FAILED
   - ✅ failureReason is set

**Test Result:** ✅ PASS if all verifications succeed

---

### Test 3: Duplicate Callback Handling

**Objective:** Verify system handles duplicate callbacks correctly (idempotency)

**Steps:**

1-6. Complete Test 1 (successful withdrawal with callback)

7. **Send Same Callback Again**

   ```bash
   curl -X POST http://localhost:8080/api/wallet/payout/callback \
     -H "Content-Type: application/json" \
     -d '{
       "id": "PAYOUT123",
       "status": "SUCCESS",
       "completedAt": "2024-01-01T10:05:00Z"
     }'
   ```

   Expected Response:

   ```json
   {
     "success": true,
     "message": "Callback processed successfully"
   }
   ```

8. **Check Logs**

   Expected Logs:

   ```
   [Payout Callback] Received: { id: 'PAYOUT123', status: 'SUCCESS', timestamp: '...' }
   [Payout] Withdrawal already processed, skipping: {
     withdrawalId: 1,
     currentStatus: 'SUCCESS',
     callbackStatus: 'SUCCESS'
   }
   [Payout Callback] Processed successfully: { id: 'PAYOUT123', status: 'SUCCESS' }
   ```

9. **Check Balance Unchanged**

   ```bash
   curl -X GET http://localhost:8080/api/wallet/balance \
     -H "Authorization: Bearer YOUR_TOKEN"
   ```

   Expected Response:

   ```json
   {
     "data": {
       "balance": 500000,
       "availableBalance": 500000,
       "pendingBalance": 0
     }
   }
   ```

   **Verify:**
   - ✅ Balance unchanged (not deducted twice)
   - ✅ Duplicate callback was ignored

**Test Result:** ✅ PASS if balance unchanged

---

### Test 4: Invalid Callback Data

**Objective:** Verify system rejects invalid callback data

**Test 4.1: Missing ID**

```bash
curl -X POST http://localhost:8080/api/wallet/payout/callback \
  -H "Content-Type: application/json" \
  -d '{
    "status": "SUCCESS"
  }'
```

Expected Response:

```json
{
  "success": false,
  "message": "Invalid callback data: id is required and must be a string"
}
```

**Test 4.2: Missing Status**

```bash
curl -X POST http://localhost:8080/api/wallet/payout/callback \
  -H "Content-Type: application/json" \
  -d '{
    "id": "PAYOUT123"
  }'
```

Expected Response:

```json
{
  "success": false,
  "message": "Invalid callback data: status is required and must be a string"
}
```

**Test 4.3: Invalid Status Value**

```bash
curl -X POST http://localhost:8080/api/wallet/payout/callback \
  -H "Content-Type: application/json" \
  -d '{
    "id": "PAYOUT123",
    "status": "INVALID_STATUS"
  }'
```

Expected Response:

```json
{
  "success": false,
  "message": "Invalid status value. Must be one of: SUCCESS, FAILED, PROCESSING"
}
```

**Test Result:** ✅ PASS if all return 400 Bad Request

---

### Test 5: Callback for Non-existent Withdrawal

**Objective:** Verify system handles callback for unknown transaction

```bash
curl -X POST http://localhost:8080/api/wallet/payout/callback \
  -H "Content-Type: application/json" \
  -d '{
    "id": "NONEXISTENT_PAYOUT",
    "status": "SUCCESS"
  }'
```

Expected Response:

```json
{
  "success": true,
  "message": "Callback processed successfully"
}
```

Expected Logs:

```
[Payout Callback] Received: { id: 'NONEXISTENT_PAYOUT', status: 'SUCCESS', timestamp: '...' }
[Payout] Withdrawal not found for PayOS transaction: NONEXISTENT_PAYOUT
[Payout Callback] Processed successfully: { id: 'NONEXISTENT_PAYOUT', status: 'SUCCESS' }
```

**Verify:**

- ✅ Returns 200 OK (to prevent PayOS retry)
- ✅ Logs warning about missing withdrawal
- ✅ No error thrown

**Test Result:** ✅ PASS

---

## Validation Tests

### Test 6: Insufficient Balance

```bash
# Assuming available balance is 100,000
curl -X POST http://localhost:8080/api/wallet/withdraw \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 200000,
    "bankCode": "VCB",
    "accountNumber": "1234567890",
    "accountHolder": "NGUYEN VAN A"
  }'
```

Expected Response:

```json
{
  "message": "Số dư không đủ. Số dư khả dụng: 100,000 VND"
}
```

**Test Result:** ✅ PASS if returns 400 Bad Request

---

### Test 7: Amount Below Minimum

```bash
curl -X POST http://localhost:8080/api/wallet/withdraw \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 10000,
    "bankCode": "VCB",
    "accountNumber": "1234567890",
    "accountHolder": "NGUYEN VAN A"
  }'
```

Expected Response:

```json
{
  "message": "Số tiền rút tối thiểu là 50,000 VND"
}
```

**Test Result:** ✅ PASS if returns 400 Bad Request

---

### Test 8: Amount Above Maximum

```bash
curl -X POST http://localhost:8080/api/wallet/withdraw \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 60000000,
    "bankCode": "VCB",
    "accountNumber": "1234567890",
    "accountHolder": "NGUYEN VAN A"
  }'
```

Expected Response:

```json
{
  "message": "Số tiền rút tối đa mỗi lần là 50,000,000 VND"
}
```

**Test Result:** ✅ PASS if returns 400 Bad Request

---

### Test 9: Exceed Daily Limit

```bash
# After withdrawing 90,000,000 today
curl -X POST http://localhost:8080/api/wallet/withdraw \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 20000000,
    "bankCode": "VCB",
    "accountNumber": "1234567890",
    "accountHolder": "NGUYEN VAN A"
  }'
```

Expected Response:

```json
{
  "message": "Vượt quá hạn mức rút tiền trong ngày. Hạn mức: 100,000,000 VND, Đã rút: 90,000,000 VND"
}
```

**Test Result:** ✅ PASS if returns 400 Bad Request

---

### Test 10: Invalid Bank Code

```bash
curl -X POST http://localhost:8080/api/wallet/withdraw \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 500000,
    "bankCode": "INVALID",
    "accountNumber": "1234567890",
    "accountHolder": "NGUYEN VAN A"
  }'
```

Expected Response:

```json
{
  "message": "Mã ngân hàng không hợp lệ"
}
```

**Test Result:** ✅ PASS if returns 400 Bad Request

---

## Test Summary Checklist

- [ ] Test 1: Successful withdrawal flow - PASS
- [ ] Test 2: Failed withdrawal flow - PASS
- [ ] Test 3: Duplicate callback handling - PASS
- [ ] Test 4: Invalid callback data - PASS
- [ ] Test 5: Callback for non-existent withdrawal - PASS
- [ ] Test 6: Insufficient balance - PASS
- [ ] Test 7: Amount below minimum - PASS
- [ ] Test 8: Amount above maximum - PASS
- [ ] Test 9: Exceed daily limit - PASS
- [ ] Test 10: Invalid bank code - PASS

## Automated Testing Script

Tạo file `test-withdrawal.sh`:

```bash
#!/bin/bash

# Configuration
API_URL="http://localhost:8080"
TOKEN="YOUR_TOKEN_HERE"

echo "=== Withdrawal System Test Suite ==="
echo ""

# Test 1: Get initial balance
echo "Test 1: Get initial balance"
curl -s -X GET "$API_URL/api/wallet/balance" \
  -H "Authorization: Bearer $TOKEN" | jq .
echo ""

# Test 2: Request withdrawal
echo "Test 2: Request withdrawal"
WITHDRAWAL_RESPONSE=$(curl -s -X POST "$API_URL/api/wallet/withdraw" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 500000,
    "bankName": "Vietcombank",
    "bankCode": "VCB",
    "accountNumber": "1234567890",
    "accountHolder": "NGUYEN VAN A"
  }')
echo "$WITHDRAWAL_RESPONSE" | jq .
WITHDRAWAL_ID=$(echo "$WITHDRAWAL_RESPONSE" | jq -r '.data.id')
echo "Withdrawal ID: $WITHDRAWAL_ID"
echo ""

# Test 3: Check balance after request
echo "Test 3: Check balance after request"
curl -s -X GET "$API_URL/api/wallet/balance" \
  -H "Authorization: Bearer $TOKEN" | jq .
echo ""

# Wait for payout processing
echo "Waiting 5 seconds for payout processing..."
sleep 5

# Test 4: Check withdrawal status
echo "Test 4: Check withdrawal status"
curl -s -X GET "$API_URL/api/wallet/withdrawals?page=1&limit=10" \
  -H "Authorization: Bearer $TOKEN" | jq .
echo ""

echo "=== Test Suite Complete ==="
```

Run script:

```bash
chmod +x test-withdrawal.sh
./test-withdrawal.sh
```

## Notes

- Replace `YOUR_TOKEN` với actual JWT token
- Replace `localhost:8080` với actual server URL
- Ensure database có test data
- Check logs sau mỗi test để verify behavior
