import 'server-only'

import { createHash, timingSafeEqual } from 'node:crypto'

/**
 * The Zapster documentation does not describe a signature for webhook
 * deliveries, so the endpoint is protected by a long random key in its URL:
 * `/api/webhooks/zapster/<key>`. Keep that URL secret and serve it over HTTPS.
 */

export function hashWebhookKey(key: string): string {
  return createHash('sha256').update(key).digest('hex')
}

/** Constant-time comparison, so response time does not leak the key. */
export function webhookKeysMatch(received: string, expected: string): boolean {
  const a = createHash('sha256').update(received).digest()
  const b = createHash('sha256').update(expected).digest()

  return timingSafeEqual(a, b)
}
