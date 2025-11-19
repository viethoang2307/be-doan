import { Bucket } from '@google-cloud/storage'
import { Request } from 'express'
import { StorageEngine } from 'multer'
import { Readable } from 'stream'

interface GCSStorageOptions {
  bucket: Bucket
  destination?: string | ((req: Request, file: Express.Multer.File) => string)
  filename?: (req: Request, file: Express.Multer.File) => string
}

interface GCSFile extends Express.Multer.File {
  gcsUri: string
  gcsPath: string
}

/**
 * Custom Multer Storage Engine for Google Cloud Storage
 * Streams files directly to GCS without buffering in memory
 */
class GCSStorageEngine implements StorageEngine {
  private bucket: Bucket
  private getDestination: (req: Request, file: Express.Multer.File) => string
  private getFilename: (req: Request, file: Express.Multer.File) => string

  constructor(options: GCSStorageOptions) {
    this.bucket = options.bucket

    // Set destination function
    if (typeof options.destination === 'function') {
      this.getDestination = options.destination
    } else if (typeof options.destination === 'string') {
      this.getDestination = () => options.destination as string
    } else {
      this.getDestination = () => 'uploads'
    }

    // Set filename function
    if (typeof options.filename === 'function') {
      this.getFilename = options.filename
    } else {
      // Default: timestamp + original filename
      this.getFilename = (req, file) => {
        const timestamp = Date.now()
        const sanitizedFilename = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_')
        return `${timestamp}-${sanitizedFilename}`
      }
    }
  }

  /**
   * Handle file upload to GCS
   * Called by multer for each file
   */
  _handleFile(req: Request, file: Express.Multer.File, callback: (error?: any, info?: Partial<GCSFile>) => void): void {
    try {
      const destination = this.getDestination(req, file)
      const filename = this.getFilename(req, file)
      const gcsPath = `${destination}/${filename}`.replace(/\/+/g, '/')
      const gcsFile = this.bucket.file(gcsPath)

      // Create write stream to GCS
      const writeStream = gcsFile.createWriteStream({
        metadata: {
          contentType: file.mimetype,
          metadata: {
            originalName: file.originalname,
            fieldName: file.fieldname,
            uploadedAt: new Date().toISOString()
          }
        },
        resumable: false // For files < 10MB, non-resumable is faster
      })

      // Track upload progress
      let uploadedBytes = 0

      // Pipe file stream to GCS
      const fileStream = file.stream as Readable

      fileStream.on('data', (chunk: Buffer) => {
        uploadedBytes += chunk.length
      })

      fileStream.pipe(writeStream)

      // Handle upload completion
      writeStream.on('finish', () => {
        const gcsUri = `gs://${this.bucket.name}/${gcsPath}`

        callback(null, {
          gcsUri,
          gcsPath,
          filename,
          path: gcsUri, // For compatibility with multer
          size: uploadedBytes,
          mimetype: file.mimetype,
          originalname: file.originalname,
          fieldname: file.fieldname
        } as Partial<GCSFile>)
      })

      // Handle upload errors
      writeStream.on('error', (error: Error) => {
        callback(new Error(`GCS upload failed: ${error.message}`))
      })

      fileStream.on('error', (error: Error) => {
        callback(new Error(`File stream error: ${error.message}`))
      })
    } catch (error) {
      callback(error instanceof Error ? error : new Error('Unknown error during GCS upload'))
    }
  }

  /**
   * Remove file from GCS
   * Called by multer if an error occurs after upload
   */
  _removeFile(
    req: Request,
    file: Express.Multer.File & { gcsPath?: string },
    callback: (error: Error | null) => void
  ): void {
    if (!file.gcsPath) {
      return callback(null)
    }

    const gcsFile = this.bucket.file(file.gcsPath)

    gcsFile
      .delete()
      .then(() => {
        callback(null)
      })
      .catch((error: Error) => {
        // Log error but don't fail - file might not exist
        console.error(`Failed to delete file from GCS: ${error.message}`)
        callback(null)
      })
  }
}

/**
 * Factory function to create GCS storage engine
 */
export function createGCSStorage(options: GCSStorageOptions): StorageEngine {
  return new GCSStorageEngine(options)
}

export default GCSStorageEngine
