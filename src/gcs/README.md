# 🔑 GCS Service Account Key

## 📝 Hướng Dẫn

Đặt file service account key JSON của bạn vào folder này với tên: **`gcs-service-account-key.json`**

## 🚀 Cách Sử Dụng

### Bước 1: Download Service Account Key

1. Vào Google Cloud Console: https://console.cloud.google.com/
2. Chọn project: `phrasal-brand-477408-m5`
3. Vào **IAM & Admin** → **Service Accounts**
4. Tạo hoặc chọn service account có role **Storage Object Admin**
5. Tab **KEYS** → **ADD KEY** → **Create new key** → **JSON**
6. File JSON sẽ download về máy

### Bước 2: Đổi Tên & Di Chuyển File

```bash
# Windows
move C:\Users\YourName\Downloads\phrasal-brand-*.json src\gcs\gcs-service-account-key.json

# Mac/Linux
mv ~/Downloads/phrasal-brand-*.json src/gcs/gcs-service-account-key.json
```

### Bước 3: Cấu Hình Bucket Name

Mở file `.env` và đảm bảo có dòng này:

```env
GCS_BUCKET_NAME=myapp-doan
```

### Bước 4: Khởi Động App

```bash
npm run dev
```

Nếu thành công, bạn sẽ thấy:

```
✅ Using GCS credentials from local file: src/gcs/gcs-service-account-key.json
✅ GCS initialized successfully with bucket: myapp-doan
Server running on port 8080
```

## ✅ Ưu Điểm

- ✅ **Không cần env variables phức tạp** - Chỉ cần đặt file JSON vào đây
- ✅ **Tự động detect** - App tự động tìm và load file
- ✅ **Đơn giản** - Không cần copy/paste JSON vào .env
- ✅ **Bảo mật** - File đã được thêm vào .gitignore

## 🔒 Bảo Mật

### ⚠️ QUAN TRỌNG

1. **File này ĐÃ được thêm vào .gitignore**
   - Không bao giờ commit file JSON vào Git
   - Kiểm tra: `git status` không thấy file này

2. **Không share file này**
   - Không gửi qua email, chat, Slack
   - Không screenshot

3. **Rotate keys định kỳ**
   - Mỗi 90 ngày nên tạo key mới

## 📁 Cấu Trúc File

File `gcs-service-account-key.json` phải có format:

```json
{
  "type": "service_account",
  "project_id": "phrasal-brand-477408-m5",
  "private_key_id": "...",
  "private_key": "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n",
  "client_email": "...@phrasal-brand-477408-m5.iam.gserviceaccount.com",
  "client_id": "...",
  "auth_uri": "https://accounts.google.com/o/oauth2/auth",
  "token_uri": "https://oauth2.googleapis.com/token",
  "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
  "client_x509_cert_url": "..."
}
```

## 🆘 Troubleshooting

### Lỗi: "Failed to read local GCS key file"

**Nguyên nhân**: File không tồn tại hoặc JSON không hợp lệ

**Giải pháp**:

1. Kiểm tra file có tên đúng: `gcs-service-account-key.json`
2. Kiểm tra file ở đúng folder: `src/gcs/`
3. Kiểm tra JSON format hợp lệ

### Lỗi: "Permission denied"

**Nguyên nhân**: Service account không có quyền

**Giải pháp**:

1. Vào Google Cloud Console
2. IAM & Admin → Service Accounts
3. Đảm bảo service account có role: **Storage Object Admin**

### App vẫn yêu cầu env variables

**Nguyên nhân**: File JSON không được tìm thấy

**Giải pháp**:

1. Đảm bảo file ở đúng vị trí: `src/gcs/gcs-service-account-key.json`
2. Restart app: `npm run dev`

## 🎯 Priority Loading

App sẽ load credentials theo thứ tự:

1. **Priority 1**: File `src/gcs/gcs-service-account-key.json` (RECOMMENDED)
2. **Priority 2**: Environment variable `GCS_CREDENTIALS_JSON`
3. **Priority 3**: Environment variable `GCS_KEY_FILE_PATH`

Nếu có file local, app sẽ dùng file đó và bỏ qua env variables!

## ✨ Current Status

- ✅ File location: `src/gcs/gcs-service-account-key.json`
- ✅ Protected by .gitignore
- ✅ Auto-detected by app
- ✅ No env variables needed (except GCS_BUCKET_NAME)

**Chỉ cần đặt file JSON vào đây và app sẽ tự động hoạt động!** 🚀
