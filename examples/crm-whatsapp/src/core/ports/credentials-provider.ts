import type { Credentials } from '../entities/credentials'

/**
 * Where the current request gets its Zapster credentials from. Self-hosted
 * mode reads the environment, demo mode reads the encrypted session cookie.
 */
export interface CredentialsProvider {
  /** Null when the visitor has not connected an instance yet. */
  getCredentials(): Promise<Credentials | null>
}
