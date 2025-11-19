import { getProjectId, loadGCSCredentials } from '@/gcs/credentials'
import { Bucket, Storage } from '@google-cloud/storage'

interface GCSConfig {
  projectId: string
  bucketName: string
  keyFilePath?: string
  credentials?: object
}

class GCSConfigService {
  private storage: Storage | null = null
  private bucket: Bucket | null = null
  private config: GCSConfig | null = null

  /**
   * Initialize GCS client with credentials
   * Priority: 1. Local file (src/gcs/gcs-service-account-key.json)
   *           2. Environment variables
   */
  public initialize(): void {
    let credentials: object | null = null
    let projectId: string | undefined
    let bucketName: string | undefined

    // Priority 1: Load from local file via credentials.ts
    credentials = loadGCSCredentials()

    if (credentials) {
      projectId = getProjectId() || undefined
      bucketName = process.env.GCS_BUCKET_NAME || 'myapp-doan'
      console.log('✅ Using GCS credentials from local file: src/gcs/gcs-service-account-key.json')
    } else {
      // Priority 2: Fall back to environment variables
      projectId = process.env.GCS_PROJECT_ID
      bucketName = process.env.GCS_BUCKET_NAME
      const keyFilePath = process.env.GCS_KEY_FILE_PATH
      const credentialsJson = process.env.GCS_CREDENTIALS_JSON

      // Validate required configuration
      if (!projectId || projectId === 'your-project-id') {
        throw new Error(
          'GCS_PROJECT_ID environment variable is required. Or place gcs-service-account-key.json in src/gcs/ folder.'
        )
      }

      if (!bucketName || bucketName === 'your-dataset-bucket') {
        throw new Error('GCS_BUCKET_NAME environment variable is required')
      }

      if (!keyFilePath && !credentialsJson) {
        throw new Error(
          'Either GCS_KEY_FILE_PATH or GCS_CREDENTIALS_JSON environment variable is required. Or place gcs-service-account-key.json in src/gcs/ folder.'
        )
      }

      // Parse credentials JSON if provided
      if (credentialsJson) {
        try {
          credentials = JSON.parse(credentialsJson)
        } catch (error) {
          throw new Error('Invalid GCS_CREDENTIALS_JSON format: must be valid JSON')
        }
      }

      // Build configuration with key file path
      this.config = {
        projectId,
        bucketName,
        keyFilePath: keyFilePath && !keyFilePath.includes('path/to/') ? keyFilePath : undefined
      }
    }

    // Using local file credentials
    if (credentials && projectId) {
      this.config = {
        projectId,
        bucketName: bucketName!,
        credentials
      }
    }

    // Validate final configuration
    if (!this.config || !this.config.projectId || !this.config.bucketName) {
      throw new Error('GCS configuration is incomplete')
    }

    // Initialize Storage client
    try {
      const storageOptions: any = {
        projectId: this.config.projectId
      }

      if (this.config.credentials) {
        storageOptions.credentials = this.config.credentials
      } else if (this.config.keyFilePath) {
        storageOptions.keyFilename = this.config.keyFilePath
      }

      this.storage = new Storage(storageOptions)
      this.bucket = this.storage.bucket(this.config.bucketName)

      console.log(`✅ GCS initialized successfully with bucket: ${this.config.bucketName}`)
    } catch (error) {
      throw new Error(`Failed to initialize GCS: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  public getStorage(): Storage {
    if (!this.storage) {
      throw new Error('GCS not initialized. Call initialize() first.')
    }
    return this.storage
  }

  public getBucket(): Bucket {
    if (!this.bucket) {
      throw new Error('GCS not initialized. Call initialize() first.')
    }
    return this.bucket
  }

  public async uploadFile(
    fileBuffer: Buffer,
    destination: string,
    options?: {
      contentType?: string
      metadata?: Record<string, string>
    }
  ): Promise<string> {
    const bucket = this.getBucket()
    const file = bucket.file(destination)

    await file.save(fileBuffer, {
      contentType: options?.contentType,
      metadata: options?.metadata,
      resumable: false
    })

    return `gs://${this.config!.bucketName}/${destination}`
  }

  public async deleteFile(destination: string): Promise<void> {
    const bucket = this.getBucket()
    const file = bucket.file(destination)
    await file.delete()
  }

  public isInitialized(): boolean {
    return this.storage !== null && this.bucket !== null
  }
}

export const gcsConfig = new GCSConfigService()
