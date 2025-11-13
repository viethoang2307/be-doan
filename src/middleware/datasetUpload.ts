import { v2 as cloudinary } from 'cloudinary'
import multer from 'multer'
import { CloudinaryStorage } from 'multer-storage-cloudinary'

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
})

const imageMimeTypes = new Set([
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/svg+xml'
])

const datasetMimeTypes = new Set([
  'application/pdf',
  'text/plain',
  'text/csv',
  'application/json',
  'application/zip',
  'application/x-zip-compressed',
  'application/x-rar-compressed',
  'application/x-7z-compressed',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/octet-stream'
])

const storage = new CloudinaryStorage({
  cloudinary,
  params: async (_req, file) => ({
    folder: file.fieldname === 'thumbnail' ? 'datasets/thumbnails' : 'datasets/files',
    resource_type: 'auto',
    use_filename: true,
    unique_filename: true
  })
})

const datasetFileFilter = (req: Express.Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const isThumbnail = file.fieldname === 'thumbnail'
  const allowedMimeTypes = isThumbnail ? imageMimeTypes : datasetMimeTypes
  const extensionRegex = /\.(csv|json|zip|rar|7z|txt|xlsx|xls|parquet)$/i
  const isAllowedExtension = extensionRegex.test(file.originalname)

  if (allowedMimeTypes.has(file.mimetype) || (!isThumbnail && isAllowedExtension)) {
    cb(null, true)
    return
  }

  const error = new multer.MulterError('LIMIT_UNEXPECTED_FILE', file.fieldname)
  error.message = `File ${file.originalname} is not supported for field ${file.fieldname}`
  cb(error)
}

const datasetUpload = multer({
  storage,
  fileFilter: datasetFileFilter,
  limits: {
    fileSize: 150 * 1024 * 1024 // 150MB
  }
})

export default datasetUpload
