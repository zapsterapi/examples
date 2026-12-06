import 'server-only'

import { and, eq, gt, inArray, lte } from 'drizzle-orm'

import type { DemoSession } from '@/core/entities/demo-session'
import type { SessionRepository } from '@/core/ports/session-repository'

import type { Database } from './client'
import { contacts, messages, sessions } from './schema'

export class DrizzleSessionRepository implements SessionRepository {
  constructor(private readonly db: Database) {}

  async create(session: DemoSession): Promise<void> {
    await this.db.insert(sessions).values(session)
  }

  async deleteExpired(now: Date): Promise<number> {
    const expired = await this.db
      .select({ id: sessions.id })
      .from(sessions)
      .where(lte(sessions.expiresAt, now))

    await this.deleteMany(expired.map((session) => session.id))

    return expired.length
  }

  deleteWithData(sessionId: string): Promise<void> {
    return this.deleteMany([sessionId])
  }

  async findActiveByWebhookKeyHash(
    webhookKeyHash: string,
    now: Date,
  ): Promise<DemoSession | null> {
    const [row] = await this.db
      .select()
      .from(sessions)
      .where(and(eq(sessions.webhookKeyHash, webhookKeyHash), gt(sessions.expiresAt, now)))
      .limit(1)

    return row ?? null
  }

  /** The session row goes first: once it is gone, no new webhook data can arrive. */
  private async deleteMany(sessionIds: string[]): Promise<void> {
    if (sessionIds.length === 0) return

    await this.db.transaction(async (tx) => {
      await tx.delete(sessions).where(inArray(sessions.id, sessionIds))
      await tx.delete(messages).where(inArray(messages.sessionId, sessionIds))
      await tx.delete(contacts).where(inArray(contacts.sessionId, sessionIds))
    })
  }
}
