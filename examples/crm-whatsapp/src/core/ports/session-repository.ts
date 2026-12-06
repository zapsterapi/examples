import type { DemoSession } from '../entities/demo-session'

export interface SessionRepository {
  create(session: DemoSession): Promise<void>
  /** Deletes every expired session with its contacts and messages. Returns how many. */
  deleteExpired(now: Date): Promise<number>
  /** Deletes the session with its contacts and messages. */
  deleteWithData(sessionId: string): Promise<void>
  /** Null when the key is unknown or the session has expired. */
  findActiveByWebhookKeyHash(webhookKeyHash: string, now: Date): Promise<DemoSession | null>
}
