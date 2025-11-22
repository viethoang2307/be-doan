import { gcsConfig } from '@/config/gcs.config'
import { injectable } from 'tsyringe'

/**
 * Service for generating signed URLs for GCS files
 * Signed URLs allow temporary access to private files without authentication
 */
@injectable()
export class GCSSignedUrlService {
  /**
   * Generate a signed URL for reading a file from GCS
   * @param gcsUri - The GCS URI (gs://bucket/path/to/file)
   * @param expiresInMinutes - How long the URL should be valid (default: 60 minutes)
   * @returns HTTPS URL that can be used to access the file
   */
  public async generateSignedReadUrl(gcsUri: string, expiresInMinutes = 60): Promise<string> {
    try {
      // Parse GCS URI to extract bucket and file path
      const { bucketName, filePath } = this.parseGCSUri(gcsUri)

      // Get the bucket and file reference
      const storage = gcsConfig.getStorage()
      const bucket = storage.bucket(bucketName)
      const file = bucket.file(filePath)

      // Check if file exists
      const [exists] = await file.exists()
      if (!exists) {
        throw new Error(`File not found in GCS: ${gcsUri}`)
      }

      // Generate signed URL
      const [signedUrl] = await file.getSignedUrl({
        version: 'v4',
        action: 'read',
        expires: Date.now() + expiresInMinutes * 60 * 1000 // Convert minutes to milliseconds
      })

      return signedUrl
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error'
      throw new Error(`Failed to generate signed URL: ${message}`)
    }
  }

  /**
   * Generate a signed URL for downloading a file (with content-disposition header)
   * @param gcsUri - The GCS URI (gs://bucket/path/to/file)
   * @param filename - The filename to use when downloading
   * @param expiresInMinutes - How long the URL should be valid (default: 1440 minutes = 24 hours)
   * @returns HTTPS URL that triggers download in browser
   */
  public async generateSignedDownloadUrl(gcsUri: string, filename: string, expiresInMinutes = 1440): Promise<string> {
    try {
      // Parse GCS URI to extract bucket and file path
      const { bucketName, filePath } = this.parseGCSUri(gcsUri)

      // Get the bucket and file reference
      const storage = gcsConfig.getStorage()
      const bucket = storage.bucket(bucketName)
      const file = bucket.file(filePath)

      // Check if file exists
      const [exists] = await file.exists()
      if (!exists) {
        throw new Error(`File not found in GCS: ${gcsUri}`)
      }

      // Generate signed URL with content-disposition header to force download
      const [signedUrl] = await file.getSignedUrl({
        version: 'v4',
        action: 'read',
        expires: Date.now() + expiresInMinutes * 60 * 1000,
        responseDisposition: `attachment; filename="${filename}"`
      })

      return signedUrl
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error'
      throw new Error(`Failed to generate signed download URL: ${message}`)
    }
  }

  /**
   * Parse GCS URI into bucket name and file path
   * @param gcsUri - URI in format gs://bucket-name/path/to/file
   * @returns Object with bucketName and filePath
   */
  private parseGCSUri(gcsUri: string): { bucketName: string; filePath: string } {
    if (!gcsUri.startsWith('gs://')) {
      throw new Error(`Invalid GCS URI format: ${gcsUri}. Expected format: gs://bucket/path`)
    }

    const match = gcsUri.match(/^gs:\/\/([^\/]+)\/(.+)$/)
    if (!match) {
      throw new Error(`Invalid GCS URI format: ${gcsUri}`)
    }

    return {
      bucketName: match[1],
      filePath: match[2]
    }
  }

  /**
   * Check if a URI is a GCS URI
   */
  public isGCSUri(uri: string): boolean {
    return uri.startsWith('gs://')
  }
}
