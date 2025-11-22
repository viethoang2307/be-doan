# GCS Signed URL Implementation Guide

## Tổng quan

Hệ thống sử dụng **Google Cloud Storage (GCS) Signed URLs** để quản lý việc đọc và download file dataset một cách an toàn.

## Kiến trúc

### 1. Upload Flow

```
User upload CSV → Backend nhận file → Upload lên GCS (private)
                                    ↓
                    Tạo signed URL tạm thời (1 giờ)
                                    ↓
                    Parse CSV để lấy metadata
                                    ↓
                    Lưu metadata vào database
```

### 2. Download Flow

```
User request download → Backend kiểm tra quyền (owner/purchased)
                                    ↓
                    Tạo signed URL (24 giờ)
                                    ↓
                    Trả URL về frontend
                                    ↓
                    User download trực tiếp từ GCS
```

## Components

### 1. GCSSignedUrlService

**File:** `src/module/dataset/services/gcs-signed-url.service.ts`

Service chính để tạo signed URLs:

- `generateSignedReadUrl(gcsUri, expiresInMinutes)` - Tạo URL để đọc file (cho backend)
- `generateSignedDownloadUrl(gcsUri, filename, expiresInMinutes)` - Tạo URL download (cho user)
- `parseGCSUri(gcsUri)` - Parse GCS URI thành bucket và file path
- `isGCSUri(uri)` - Kiểm tra xem URI có phải GCS không

### 2. DatasetSchemaService (Updated)

**File:** `src/module/dataset/services/dataset-schema.service.ts`

Đã được update để:

- Tự động detect GCS URI
- Tạo signed URL trước khi parse CSV
- Parse CSV qua signed URL (không cần public file)

### 3. DatasetService (Updated)

**File:** `src/module/dataset/services/dataset.service.ts`

Thêm method mới:

- `generateDownloadUrl(datasetId, userId)` - Tạo download URL cho user

Flow:

1. Kiểm tra dataset tồn tại
2. Kiểm tra quyền (owner hoặc đã mua)
3. Tạo signed URL với tên file gốc
4. Trả về URL (valid 24 giờ)

### 4. Download API

**Endpoint:** `GET /api/datasets/:id/download`

**Headers:**

```
Authorization: Bearer <token>
```

**Response:**

```json
{
  "data": {
    "downloadUrl": "https://storage.googleapis.com/bucket/file.csv?X-Goog-Signature=..."
  },
  "message": "Download URL generated successfully"
}
```

## Cách sử dụng

### Backend: Parse CSV khi upload

```typescript
// Tự động xử lý trong createDataset
// Code sẽ tự động:
// 1. Upload file lên GCS
// 2. Tạo signed URL
// 3. Parse CSV
// 4. Lưu metadata
```

### Frontend: Download file

```typescript
// 1. Request download URL
const response = await fetch('/api/datasets/123/download', {
  headers: {
    Authorization: `Bearer ${token}`
  }
})

const { data } = await response.json()

// 2. Download file
window.location.href = data.downloadUrl
// hoặc
window.open(data.downloadUrl, '_blank')
```

## Bảo mật

### File luôn private

- File trên GCS không public
- Chỉ truy cập được qua signed URL

### Kiểm soát access

- Backend kiểm tra quyền trước khi tạo URL
- Chỉ owner hoặc người mua mới có URL

### Tự động expire

- URL đọc file (backend): 1 giờ
- URL download (user): 24 giờ
- Sau khi hết hạn, URL không dùng được nữa

### Audit trail

- Mỗi lần request download được log
- Biết ai đã request, khi nào

## Lưu ý quan trọng

### 1. GCS Credentials

Đảm bảo đã cấu hình GCS credentials:

- File: `src/gcs/gcs-service-account-key.json`
- Hoặc environment variables

### 2. Permissions

Service account cần có quyền:

- `storage.objects.get` - Đọc file
- `storage.objects.create` - Upload file
- `storage.buckets.get` - Access bucket

### 3. Expiration Times

Có thể điều chỉnh thời gian expire:

```typescript
// Đọc file (backend) - ngắn hạn
await gcsService.generateSignedReadUrl(uri, 60) // 1 giờ

// Download (user) - dài hạn
await gcsService.generateSignedDownloadUrl(uri, filename, 1440) // 24 giờ
```

### 4. Purchase Verification

Hiện tại code có placeholder cho purchase check:

```typescript
// TODO: Implement purchase verification
// const hasPurchased = await this.checkUserPurchase(userId, datasetId)
```

Bạn cần implement logic này khi có module payment.

## Testing

### Test upload CSV

```bash
curl -X POST http://localhost:3000/api/datasets \
  -H "Authorization: Bearer <token>" \
  -F "datasetFile=@test.csv" \
  -F "name=Test Dataset" \
  -F "price=0" \
  -F "license=MIT" \
  -F "terms=Free to use"
```

### Test download

```bash
curl -X GET http://localhost:3000/api/datasets/1/download \
  -H "Authorization: Bearer <token>"
```

## Troubleshooting

### Lỗi: "Failed to generate signed URL"

- Kiểm tra GCS credentials
- Kiểm tra service account permissions
- Kiểm tra file tồn tại trên GCS

### Lỗi: "You must purchase this dataset"

- Dataset không free (price > 0)
- User không phải owner
- Chưa implement purchase verification

### Lỗi: "Failed to open CSV"

- File không phải CSV
- File bị corrupt
- Signed URL đã expire (hiếm khi xảy ra vì tạo mới mỗi lần)

## Next Steps

1. **Implement Purchase Verification**
   - Tạo bảng `purchases` hoặc `orders`
   - Check user đã mua dataset chưa
   - Update logic trong `generateDownloadUrl`

2. **Add Download Tracking**
   - Log mỗi lần download
   - Track số lượng downloads
   - Analytics

3. **Add Rate Limiting**
   - Giới hạn số lần request download URL
   - Prevent abuse

4. **Add File Preview**
   - Tạo signed URL ngắn hạn cho preview
   - Show first N rows của CSV
