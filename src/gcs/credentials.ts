import fs from 'fs'
import path from 'path'

interface GCSCredentials {
  type: string
  project_id: string
  private_key_id: string
  private_key: string
  client_email: string
  client_id: string
  auth_uri: string
  token_uri: string
  auth_provider_x509_cert_url: string
  client_x509_cert_url: string
  universe_domain?: string
}

/**
 * Load GCS credentials from local JSON file
 * @returns GCS credentials object or null if file not found
 */
export function loadGCSCredentials(): GCSCredentials | null {
  try {
    // Try multiple possible paths (for both ts-node and compiled versions)
    const possiblePaths = [
      path.join(__dirname, 'gcs-service-account-key.json'),
      path.join(process.cwd(), 'src', 'gcs', 'gcs-service-account-key.json'),
      path.join(process.cwd(), 'dist', 'gcs', 'gcs-service-account-key.json')
    ]

    let keyFilePath: string | null = null
    for (const testPath of possiblePaths) {
      if (fs.existsSync(testPath)) {
        keyFilePath = testPath
        break
      }
    }

    if (!keyFilePath) {
      console.log('GCS credentials file not found in any of these locations:')
      possiblePaths.forEach(p => console.log(`  - ${p}`))
      return null
    }

    const fileContent = fs.readFileSync(keyFilePath, 'utf8')
    const credentials = JSON.parse(fileContent) as GCSCredentials

    console.log(`✅ Loaded GCS credentials from: ${keyFilePath}`)
    return credentials
  } catch (error) {
    console.error('Failed to load GCS credentials:', error instanceof Error ? error.message : 'Unknown error')
    return null
  }
}

/**
 * Get project ID from credentials
 */
export function getProjectId(): string | null {
  const credentials = loadGCSCredentials()
  return credentials?.project_id || null
}

/**
 * Get credentials object for GCS Storage initialization
 */
export function getCredentialsObject(): object | null {
  return loadGCSCredentials()
}
