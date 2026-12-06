import 'server-only'

import { and, asc, eq } from 'drizzle-orm'

import type { Message } from '@/core/entities/message'
import type { MessageRepository } from '@/core/ports/message-repository'

import type { Database } from './client'
import { messages } from './schema'

export class DrizzleMessageRepository implements MessageRepository {
  constructor(private readonly db: Database) {}

  async insertIfNew(message: Message): Promise<boolean> {
    const inserted = await this.db
      .insert(messages)
      .values(message)
      .onConflictDoNothing({ target: [messages.sessionId, messages.id] })
      .returning({ id: messages.id })

    return inserted.length > 0
  }

  listByContact(sessionId: string, contactId: string): Promise<Message[]> {
    return this.db
      .select()
      .from(messages)
      .where(and(eq(messages.sessionId, sessionId), eq(messages.contactId, contactId)))
      .orderBy(asc(messages.sentAt))
  }
}
