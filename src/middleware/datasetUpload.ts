import { gcsConfig } from '@/config/gcs.config'
import { datasetFileFilter, thumbnailFileFilter } from '@/middleware/storage/fileFilters'
import { createGCSStorage } from '@/middleware/storage/gcsStorage'
import { v2 as cloudinary } from 'cloudinary'
import { Request } from 'express'
import multer, { StorageEngine } from 'multer'
import { CloudinaryStorage } from 'multer-storage-cloudinary'

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
})

// Cloudinary storage for thumbnails
const cloudinaryStorage = new CloudinaryStorage({
  cloudinary,
  params: async (_req, file) => ({
    folder: 'datasets/thumbnails',
    resource_type: 'auto',
    use_filename: true,
    unique_filename: true
  })
})

// GCS storage for dataset files (lazy initialization)
let gcsStorage: StorageEngine | null = null

const getGCSStorage = () => {
  if (!gcsStorage) {
    if (!gcsConfig.isInitialized()) {
      throw new Error(
        'GCS is not initialized. Please configure GCS or place gcs-service-account-key.json in src/gcs/ folder.'
      )
    }

    gcsStorage = createGCSStorage({
      bucket: gcsConfig.getBucket(),
      destination: 'datasets/files',
      filename: (req, file) => {
        const timestamp = Date.now()
        const sanitizedFilename = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_')
        return `${timestamp}-${sanitizedFilename}`
      }
    })
  }
  return gcsStorage
}

// GCS storage for test dataset files (lazy initialization)
let gcsTestStorage: StorageEngine | null = null

const getGCSTestStorage = () => {
  if (!gcsTestStorage) {
    if (!gcsConfig.isInitialized()) {
      throw new Error(
        'GCS is not initialized. Please configure GCS or place gcs-service-account-key.json in src/gcs/ folder.'
      )
    }

    gcsTestStorage = createGCSStorage({
      bucket: gcsConfig.getBucket(),
      destination: 'datasets/test-files',
      filename: (req, file) => {
        const timestamp = Date.now()
        const sanitizedFilename = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_')
        return `test-${timestamp}-${sanitizedFilename}`
      }
    })
  }
  return gcsTestStorage
}

/**
 * Dual storage engine that routes files to different storages based on field name
 */
class DualStorageEngine implements StorageEngine {
  _handleFile(
    req: Request,
    file: Express.Multer.File,
    callback: (error?: any, info?: Partial<Express.Multer.File>) => void
  ): void {
    try {
      // Route to appropriate storage based on field name
      if (file.fieldname === 'datasetFile') {
        // Use GCS storage for dataset files
        const storage = getGCSStorage()
        storage._handleFile(req, file, callback)
      } else if (file.fieldname === 'testDatasetFile') {
        // Use GCS storage for test dataset files
        const storage = getGCSTestStorage()
        storage._handleFile(req, file, callback)
      } else if (file.fieldname === 'thumbnail') {
        // Use Cloudinary storage for thumbnails
        cloudinaryStorage._handleFile(req, file, callback)
      } else {
        callback(new Error(`Unexpected field: ${file.fieldname}`))
      }
    } catch (error) {
      callback(error instanceof Error ? error : new Error('Storage error'))
    }
  }

  _removeFile(req: Request, file: Express.Multer.File, callback: (error: Error | null) => void): void {
    try {
      // Route to appropriate storage based on field name
      if (file.fieldname === 'datasetFile') {
        const storage = getGCSStorage()
        storage._removeFile(req, file, callback)
      } else if (file.fieldname === 'testDatasetFile') {
        const storage = getGCSTestStorage()
        storage._removeFile(req, file, callback)
      } else if (file.fieldname === 'thumbnail') {
        cloudinaryStorage._removeFile(req, file, callback)
      } else {
        callback(null)
      }
    } catch (error) {
      callback(error instanceof Error ? error : new Error('Storage error'))
    }
  }
}

/**
 * Combined file filter for dataset, test dataset, and thumbnail
 */
const combinedFileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  if (file.fieldname === 'datasetFile') {
    datasetFileFilter(req, file, cb)
  } else if (file.fieldname === 'testDatasetFile') {
    // Test dataset file has stricter size limit (10MB)
    if (file.size && file.size > 10 * 1024 * 1024) {
      const error = new Error('Test dataset file must not exceed 10MB')
      return cb(error)
    }
    datasetFileFilter(req, file, cb)
  } else if (file.fieldname === 'thumbnail') {
    thumbnailFileFilter(req, file, cb)
  } else {
    const error = new multer.MulterError('LIMIT_UNEXPECTED_FILE', file.fieldname)
    error.message = `Unexpected field: ${file.fieldname}. Only 'datasetFile', 'testDatasetFile', and 'thumbnail' are allowed.`
    cb(error)
  }
}

/**
 * Single multer instance with dual storage
 */
const datasetUpload = multer({
  storage: new DualStorageEngine(),
  fileFilter: combinedFileFilter,
  limits: {
    fileSize: 150 * 1024 * 1024, // 150MB max (for main dataset files)
    files: 3 // Max 3 files (datasetFile + testDatasetFile + thumbnail)
  }
})

export default datasetUpload
