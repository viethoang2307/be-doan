# 🚀 Quick Setup Guide - Google Cloud Storage

## ⚠️ QUAN TRỌNG

App hiện tại sẽ **KHÔNG CHẠY** được cho đến khi bạn cấu hình GCS credentials đúng trong file `.env`.

## Bước 1: Tạo Google Cloud Project & Bucket

### 1.1. Truy cập Google Cloud Console

- Vào: https://console.cloud.google.com/
- Đăng nhập với Google account

### 1.2. Tạo hoặc chọn Project

- Click vào dropdown project ở top bar
- Chọn project hiện có HOẶC tạo mới: "New Project"
- Ghi nhớ **Project ID** (ví dụ: `my-project-12345`)

### 1.3. Tạo Storage Bucket

1. Vào menu → **Cloud Storage** → **Buckets**
2. Click **CREATE BUCKET**
3. Điền thông tin:
   - **Name**: Tên unique (ví dụ: `my-app-datasets-2024`)
   - **Location type**: Region
   - **Location**: Chọn gần server (ví dụ: `asia-southeast1` cho Singapore)
   - **Storage class**: Standard
   - **Access control**: Uniform
4. Click **CREATE**

## Bước 2: Tạo Service Account & Key

### 2.1. Tạo Service Account

1. Vào menu → **IAM & Admin** → **Service Accounts**
2. Click **CREATE SERVICE ACCOUNT**
3. Điền:
   - **Name**: `dataset-upload-service`
   - **Description**: "Service account for dataset file uploads"
4. Click **CREATE AND CONTINUE**

### 2.2. Gán Quyền (Role)

1. Trong bước "Grant this service account access to project"
2. Chọn role: **Storage Object Admin**
   - Hoặc search: `Storage Object Admin`
3. Click **CONTINUE** → **DONE**

### 2.3. Tạo Key File

1. Click vào service account vừa tạo
2. Tab **KEYS** → **ADD KEY** → **Create new key**
3. Chọn **JSON**
4. Click **CREATE**
5. File JSON sẽ tự động download

### 2.4. Lưu Key File

1. Di chuyển file JSON vào project folder:

   ```bash
   # Ví dụ:
   mv ~/Downloads/my-project-12345-abc123.json ./gcs-service-account-key.json
   ```

2. **QUAN TRỌNG**: Thêm vào `.gitignore`:
   ```
   # Google Cloud Service Account Keys
   gcs-service-account-key.json
   *-service-account-key.json
   ```

## Bước 3: Cấu hình .env

Mở file `.env` và cập nhật các giá trị GCS:

```env
# Google Cloud Storage Configuration
GCS_PROJECT_ID=my-project-12345                    # ← Thay bằng Project ID của bạn
GCS_BUCKET_NAME=my-app-datasets-2024               # ← Thay bằng Bucket name của bạn
GCS_KEY_FILE_PATH=./gcs-service-account-key.json   # ← Đường dẫn đến key file
```

**Ví dụ thực tế:**

```env
GCS_PROJECT_ID=doan-project-2024
GCS_BUCKET_NAME=doan-datasets-bucket
GCS_KEY_FILE_PATH=./gcs-service-account-key.json
```

## Bước 4: Khởi động App

```bash
npm run dev
```

Nếu thành công, bạn sẽ thấy:

```
GCS initialized successfully with bucket: your-bucket-name
GCS configuration initialized successfully
Server running on port 8080
```

## ❌ Troubleshooting

### Lỗi: "GCS_PROJECT_ID environment variable is required"

**Giải pháp**: Kiểm tra file `.env` có đúng giá trị GCS_PROJECT_ID không (không phải `your-project-id`)

### Lỗi: "Failed to initialize GCS"

**Nguyên nhân**: Key file không hợp lệ hoặc không tìm thấy

**Giải pháp**:

1. Kiểm tra đường dẫn `GCS_KEY_FILE_PATH` đúng chưa
2. Kiểm tra file JSON có tồn tại không
3. Kiểm tra nội dung file JSON có hợp lệ không

### Lỗi: "Permission denied"

**Nguyên nhân**: Service account không có quyền

**Giải pháp**:

1. Vào IAM & Admin → Service Accounts
2. Click vào service account
3. Tab **PERMISSIONS**
4. Đảm bảo có role **Storage Object Admin**

## 🎯 Test Upload

Sau khi app chạy thành công, test upload:

```bash
curl -X POST http://localhost:8080/api/datasets \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "datasetFile=@test.csv" \
  -F "name=Test Dataset" \
  -F "price=99.99" \
  -F "license=MIT" \
  -F "terms=Test terms"
```

## 📝 Lưu Ý

1. **Bảo mật**: KHÔNG commit file key JSON vào Git
2. **Chi phí**: GCS Standard storage ~$0.02/GB/month
3. **File types**: Chỉ chấp nhận CSV và SQL cho dataset
4. **File size**: Max 150MB cho dataset, 10MB cho thumbnail

## 🆘 Cần Trợ Giúp?

Xem chi tiết trong file: `.kiro/specs/gcs-dataset-upload/SETUP_GUIDE.md`
