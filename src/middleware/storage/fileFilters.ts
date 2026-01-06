import multer from 'multer'

export const datasetFileFilter = (
  req: Express.Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
): void => {
  // Allowed extensions for dataset files
  const allowedExtensions = /\.(csv)$/i

  // Allowed MIME types for dataset files
  const allowedMimeTypes = new Set(['text/csv', 'application/csv', 'text/x-csv'])

  // Check file extension
  const hasValidExtension = allowedExtensions.test(file.originalname)

  // Check MIME type
  const hasValidMimeType = allowedMimeTypes.has(file.mimetype)

  if (hasValidExtension) {
    cb(null, true)
    return
  }

  // Also accept if MIME type is valid (fallback)
  if (hasValidMimeType) {
    cb(null, true)
    return
  }

  // Reject file with descriptive error
  const error = new multer.MulterError('LIMIT_UNEXPECTED_FILE', file.fieldname)
  error.message = `Only CSV files are supported for dataset. File "${file.originalname}" is not supported.`
  cb(error)
}

/**
 * File filter for thumbnail images - Only image files
 */
export const thumbnailFileFilter = (
  req: Express.Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
): void => {
  // Allowed MIME types for thumbnail images
  const allowedImageMimeTypes = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'])

  // Check MIME type
  if (allowedImageMimeTypes.has(file.mimetype)) {
    cb(null, true)
    return
  }

  // Reject file with descriptive error
  const error = new multer.MulterError('LIMIT_UNEXPECTED_FILE', file.fieldname)
  error.message = `Only image files are supported for thumbnail. File "${file.originalname}" is not supported.`
  cb(error)
}
