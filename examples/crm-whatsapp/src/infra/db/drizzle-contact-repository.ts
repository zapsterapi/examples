import 'server-only'

import { and, desc, eq } from 'drizzle-orm'

import type { Contact, Stage } from '@/core/entities/contact'
import type { ContactRepository } from '@/core/ports/contact-repository'

import type { Database } from './client'
import { contacts } from './schema'

export class DrizzleContactRepository implements ContactRepository {
  constructor(private readonly db: Database) {}

  async findById(sessionId: string, id: string): Promise<Contact | null> {
    const [row] = await this.db
      .select()
      .from(contacts)
      .where(and(eq(contacts.sessionId, sessionId), eq(contacts.id, id)))
      .limit(1)

    return row ?? null
  }

  listBySession(sessionId: string): Promise<Contact[]> {
    return this.db
      .select()
      .from(contacts)
      .where(eq(contacts.sessionId, sessionId))
      .orderBy(desc(contacts.lastMessageAt))
  }

  async save(contact: Contact): Promise<void> {
    await this.db
      .insert(contacts)
      .values(contact)
      .onConflictDoUpdate({
        set: {
          lastInboundAt: contact.lastInboundAt,
          lastMessageAt: contact.lastMessageAt,
          lastMessagePreview: contact.lastMessagePreview,
          name: contact.name,
          phoneNumber: contact.phoneNumber,
        },
        target: [contacts.sessionId, contacts.id],
      })
  }

  async updateStage(sessionId: string, id: string, stage: Stage): Promise<boolean> {
    const updated = await this.db
      .update(contacts)
      .set({ stage })
      .where(and(eq(contacts.sessionId, sessionId), eq(contacts.id, id)))
      .returning({ id: contacts.id })

    return updated.length > 0
  }
}
