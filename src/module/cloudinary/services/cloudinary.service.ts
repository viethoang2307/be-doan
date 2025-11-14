import cloudinary from '@/module/cloudinary/config/cloudinary.config'
import { UploadApiResponse } from 'cloudinary'
import streamifier from 'streamifier'

export interface CloudinaryResponse extends UploadApiResponse {}

export class CloudinaryService {
  /**
   * Upload file to Cloudinary using streams
   * @param file - Express Multer File
   * @returns Promise with CloudinaryResponse
   */
  uploadFile(file: Express.Multer.File): Promise<CloudinaryResponse> {
    return new Promise<CloudinaryResponse>((resolve, reject) => {
      // Validate file buffer
      if (!file || !file.buffer) {
        return reject(new Error('File buffer is required'))
      }

      if (!Buffer.isBuffer(file.buffer)) {
        return reject(new Error('File buffer must be a valid Buffer'))
      }

      const uploadStream = cloudinary.uploader.upload_stream(
        {
          resource_type: 'auto',
          use_filename: true,
          unique_filename: true
        },
        (error, result) => {
          if (error) return reject(error)
          if (!result) return reject(new Error('Upload failed with no result'))
          resolve(result)
        }
      )

      // Create read stream from buffer and pipe to upload stream
      const readStream = streamifier.createReadStream(file.buffer)

      readStream.on('error', (error) => {
        reject(new Error(`Read stream error: ${error.message}`))
      })

      uploadStream.on('error', (error) => {
        reject(new Error(`Upload stream error: ${error.message}`))
      })

      readStream.pipe(uploadStream)
    })
  }

  /**
   * Delete file from Cloudinary
   * @param publicId - Public ID of the file to delete
   * @returns Promise with CloudinaryResponse
   */
  async deleteFile(publicId: string): Promise<CloudinaryResponse> {
    return cloudinary.uploader.destroy(publicId)
  }

  /**
   * Delete multiple files from Cloudinary
   * @param publicIds - Array of Public IDs to delete
   * @returns Promise with deletion results
   */
  public async deleteFiles(publicIds: string[]): Promise<any> {
    try {
      const result = await cloudinary.api.delete_resources(publicIds)
      return result
    } catch (error: any) {
      throw new Error(`Failed to delete files from Cloudinary: ${error?.message || 'Unknown error'}`)
    }
  }

  /**
   * Get details of a file from Cloudinary
   * @param publicId - Public ID of the file
   * @returns Promise with file details
   */
  public async getFileDetails(publicId: string): Promise<any> {
    try {
      const result = await cloudinary.api.resource(publicId)
      return result
    } catch (error: any) {
      throw new Error(`Failed to get file details from Cloudinary: ${error?.message || 'Unknown error'}`)
    }
  }
}
