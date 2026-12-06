/** What a request needs to act on behalf of one tenant. */
export interface Credentials {
  instanceId: string
  /** Tenant boundary used on every database row. */
  sessionId: string
  /** Zapster API token. Never persisted and never logged. */
  token: string
}
