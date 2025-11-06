import { v2 as cloudinary } from 'cloudinary'
import multer from 'multer'
import { CloudinaryStorage } from 'multer-storage-cloudinary'

// Cấu hình Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
})

// Cấu hình storage cho Cloudinary - Challenge Files
const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'challenge-data-files',
    allowed_formats: [
      'jpg',
      'png',
      'pdf',
      'csv',
      'json',
      'txt',
      'zip',
      'xlsx',
      'xls',
      'parquet',
      'h5',
      'pkl',
      'joblib'
    ],
    resource_type: 'auto'
  } as any
})

// Kiểm tra loại file
const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedMimeTypes = [
    // Images
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    // Documents
    'application/pdf',
    'text/plain',
    'text/csv',
    'application/json',
    // Data files
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    // Compressed
    'application/zip',
    'application/x-zip-compressed',
    'application/x-rar-compressed',
    'application/x-7z-compressed',
    // Machine learning
    'application/octet-stream' // For .h5, .pkl, .parquet, etc.
  ]

  if (allowedMimeTypes.includes(file.mimetype) || file.originalname.match(/\.(csv|json|parquet|h5|pkl|joblib|txt)$/)) {
    cb(null, true)
  } else {
    const err = new multer.MulterError('LIMIT_UNEXPECTED_FILE')
    err.message = `Định dạng file ${file.originalname} không được hỗ trợ`
    cb(err)
  }
}

// Khởi tạo middleware upload
const challengeFileUpload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 100 * 1024 * 1024 // giới hạn 100MB cho data files
  }
})

export default challengeFileUpload

