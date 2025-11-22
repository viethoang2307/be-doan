# Test Download URL Commands

## Hiện tại bạn đang thấy gì?

Log bạn thấy là từ **upload flow** - khi upload CSV, code tự động parse để lấy metadata:

```
[GCS Signed URL] Generating read URL for: gs://myapp-doan/datasets/files/1763825425061-username.csv
[GCS Signed URL] Expiration: 60 minutes
[GCS Signed URL] Bucket: myapp-doan, Path: datasets/files/1763825425061-username.csv
[GCS Signed URL] File exists: ✓
[GCS Signed URL] Generated successfully
[GCS Signed URL] URL length: 853 characters
```

Đây là signed URL **tạm thời** (60 phút) để backend đọc và parse CSV.

## Để test Download URL (cho user)

Bạn cần gọi API download endpoint:

### 1. Lấy Dataset ID

Từ response khi upload, hoặc:

```bash
curl -X GET http://localhost:3000/api/datasets \
  -H "Authorization: Bearer YOUR_TOKEN"
```

Tìm dataset vừa upload, lấy `id` (ví dụ: `id: 123`)

### 2. Request Download URL

```bash
curl -X GET http://localhost:3000/api/datasets/123/download \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Thay `123` bằng dataset ID thực tế của bạn**

### 3. Expected Response

```json
{
  "data": {
    "downloadUrl": "https://storage.googleapis.com/myapp-doan/datasets/files/1763825425061-username.csv?X-Goog-Algorithm=GOOG4-RSA-SHA256&X-Goog-Credential=...&X-Goog-Date=20241122T000000Z&X-Goog-Expires=86400&X-Goog-SignedHeaders=host&response-content-disposition=attachment%3B%20filename%3D%22username.csv%22&X-Goog-Signature=..."
  },
  "message": "Download URL generated successfully"
}
```

### 4. Expected Console Log

```
[Download Request] User 1 requesting download for dataset 123
[Dataset Service] Generating download URL for dataset 123, user 1
[Dataset Service] Dataset found: Your Dataset Name
[Dataset Service] Price: 0, Owner: 1
[Dataset Service] Access check - isFree: true, isOwner: true
[Dataset Service] Access granted ✓
[Dataset Service] File found: gs://myapp-doan/datasets/files/1763825425061-username.csv
[Dataset Service] Original filename: username.csv
[GCS Download URL] Generating download URL for: gs://myapp-doan/datasets/files/1763825425061-username.csv
[GCS Download URL] Filename: username.csv
[GCS Download URL] Expiration: 1440 minutes (24 hours)
[GCS Download URL] Bucket: myapp-doan, Path: datasets/files/1763825425061-username.csv
[GCS Download URL] File exists: ✓
[GCS Download URL] Generated successfully
[GCS Download URL] URL: https://storage.googleapis.com/myapp-doan/datasets/files/1763825425061-username.csv?X-Goog-Algorithm=...
[GCS Download URL] Full URL: https://storage.googleapis.com/myapp-doan/datasets/files/1763825425061-username.csv?X-Goog-Algorithm=GOOG4-RSA-SHA256&X-Goog-Credential=...
[Dataset Service] Signed URL generated successfully
[Signed URL Generated] Dataset 123: https://storage.googleapis.com/myapp-doan/datasets/files/1763825425061-username.csv?X-Goog-Algorithm=...
[URL Expiration] Valid for 24 hours from now
```

### 5. Test Download

Copy URL từ response và test:

**Option A: Browser**

```
Paste URL vào browser → File sẽ download tự động
```

**Option B: curl**

```bash
curl -o downloaded-file.csv "PASTE_FULL_URL_HERE"
```

**Option C: wget**

```bash
wget -O downloaded-file.csv "PASTE_FULL_URL_HERE"
```

## So sánh 2 loại URL

### Upload/Parse URL (60 phút)

- **Mục đích**: Backend đọc file để parse CSV
- **Expiration**: 60 phút
- **Khi nào**: Tự động khi upload CSV
- **Response-disposition**: Không có (chỉ đọc)

### Download URL (24 giờ)

- **Mục đích**: User download file
- **Expiration**: 24 giờ (1440 phút)
- **Khi nào**: User request qua API `/datasets/:id/download`
- **Response-disposition**: `attachment; filename="username.csv"` (force download)

## Quick Test Script

```bash
#!/bin/bash

# 1. Get your token
TOKEN="your_token_here"

# 2. Upload dataset (optional if already uploaded)
DATASET_ID=$(curl -X POST http://localhost:3000/api/datasets \
  -H "Authorization: Bearer $TOKEN" \
  -F "datasetFile=@test.csv" \
  -F "name=Test Dataset" \
  -F "price=0" \
  -F "license=MIT" \
  -F "terms=Free" \
  | jq -r '.data.id')

echo "Dataset ID: $DATASET_ID"

# 3. Get download URL
DOWNLOAD_URL=$(curl -X GET "http://localhost:3000/api/datasets/$DATASET_ID/download" \
  -H "Authorization: Bearer $TOKEN" \
  | jq -r '.data.downloadUrl')

echo "Download URL: $DOWNLOAD_URL"

# 4. Download file
curl -o downloaded-file.csv "$DOWNLOAD_URL"

echo "File downloaded successfully!"
```

## Troubleshooting

### Không thấy full URL trong log?

- Đã update code để show full URL
- Restart server và test lại

### API trả về 404?

- Check route đã được register chưa
- Verify endpoint: `GET /api/datasets/:id/download`

### API trả về 401?

- Check token còn valid không
- Verify header: `Authorization: Bearer <token>`

### API trả về "Dataset not found"?

- Check dataset ID đúng chưa
- Verify dataset tồn tại: `GET /api/datasets/:id`

### API trả về "You must purchase this dataset"?

- Dataset có `price > 0`
- User không phải owner
- Set `price = 0` để test hoặc login với owner account
