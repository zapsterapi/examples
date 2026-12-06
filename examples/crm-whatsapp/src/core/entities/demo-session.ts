/**
 * A demo visitor. The row exists so a webhook delivery can be mapped to the
 * right tenant without the cookie. It never stores the API token.
 */
export interface DemoSession {
  createdAt: Date
  expiresAt: Date
  id: string
  /** SHA-256 of the key in the webhook URL of this session. */
  webhookKeyHash: string
}

/** How long a demo session and its data live. */
export const DEMO_SESSION_TTL_MS = 24 * 60 * 60 * 1000
