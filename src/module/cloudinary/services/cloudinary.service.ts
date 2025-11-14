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
      const uploadStream = cloudinary.uploader.upload_stream((error, result) => {
        if (error) return reject(error)
        if (!result) return reject(new Error('Upload failed with no result'))
        resolve(result)
      })

      streamifier.createReadStream(file.buffer).pipe(uploadStream)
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
