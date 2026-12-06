import { randomUUID } from 'node:crypto'

import { beforeAll, describe, expect, it } from 'vitest'

import type { Message } from '@/core/entities/message'
import { makeContact } from '@/core/testing/factories'

import { connectDatabase, type Database } from './client'
import { DrizzleContactRepository } from './drizzle-contact-repository'
import { DrizzleMessageRepository } from './drizzle-message-repository'
import { DrizzleSessionRepository } from './drizzle-session-repository'

function makeMessage(overrides: Partial<Message> = {}): Message {
  return {
    contactId: randomUUID(),
    direction: 'inbound',
    id: randomUUID(),
    sentAt: new Date('2026-01-10T12:00:00.000Z'),
    sessionId: randomUUID(),
    text: `hello ${randomUUID()}`,
    type: 'text',
    ...overrides,
  }
}

/** Runs against a real Postgres engine (PGlite in memory) with the real migrations. */
describe('drizzle repositories', () => {
  let db: Database

  beforeAll(async () => {
    db = await connectDatabase({ databaseUrl: undefined, pgliteDataDir: 'memory://' })
  })

  describe('contacts', () => {
    it('saves, reads and replaces a contact', async () => {
      const repository = new DrizzleContactRepository(db)
      const contact = makeContact()
      const preview = `updated ${randomUUID()}`

      await repository.save(contact)
      await repository.save({ ...contact, lastMessagePreview: preview })

      expect(await repository.findById(contact.sessionId, contact.id)).toEqual({
        ...contact,
        lastMessagePreview: preview,
      })
    })

    it('lists only the contacts of the session, newest first', async () => {
      const repository = new DrizzleContactRepository(db)
      const sessionId = randomUUID()
      const older = makeContact({ lastMessageAt: new Date('2026-01-10T10:00:00.000Z'), sessionId })
      const newer = makeContact({ lastMessageAt: new Date('2026-01-10T11:00:00.000Z'), sessionId })
      await repository.save(older)
      await repository.save(newer)
      await repository.save(makeContact())

      const listed = await repository.listBySession(sessionId)

      expect(listed.map((contact) => contact.id)).toEqual([newer.id, older.id])
    })

    it('updates the stage only inside the session', async () => {
      const repository = new DrizzleContactRepository(db)
      const contact = makeContact()
      await repository.save(contact)

      expect(await repository.updateStage(randomUUID(), contact.id, 'closed')).toBe(false)
      expect(await repository.updateStage(contact.sessionId, contact.id, 'closed')).toBe(true)
      expect((await repository.findById(contact.sessionId, contact.id))?.stage).toBe('closed')
    })
  })

  describe('messages', () => {
    it('inserts a message only once per session', async () => {
      const repository = new DrizzleMessageRepository(db)
      const message = makeMessage()

      expect(await repository.insertIfNew(message)).toBe(true)
      expect(await repository.insertIfNew(message)).toBe(false)
      expect(await repository.listByContact(message.sessionId, message.contactId)).toEqual([
        message,
      ])
    })

    it('accepts the same message id in another session', async () => {
      const repository = new DrizzleMessageRepository(db)
      const message = makeMessage()
      await repository.insertIfNew(message)

      expect(await repository.insertIfNew({ ...message, sessionId: randomUUID() })).toBe(true)
    })

    it('lists a conversation oldest first', async () => {
      const repository = new DrizzleMessageRepository(db)
      const first = makeMessage({ sentAt: new Date('2026-01-10T10:00:00.000Z') })
      const second = { ...first, id: randomUUID(), sentAt: new Date('2026-01-10T10:01:00.000Z') }
      await repository.insertIfNew(second)
      await repository.insertIfNew(first)

      const listed = await repository.listByContact(first.sessionId, first.contactId)

      expect(listed.map((message) => message.id)).toEqual([first.id, second.id])
    })
  })

  describe('sessions', () => {
    const HOUR = 60 * 60 * 1000

    function makeSession(expiresAt: Date) {
      return {
        createdAt: new Date('2026-01-10T12:00:00.000Z'),
        expiresAt,
        id: randomUUID(),
        webhookKeyHash: randomUUID(),
      }
    }

    it('finds a session by its webhook key hash only while it is active', async () => {
      const repository = new DrizzleSessionRepository(db)
      const now = new Date('2026-01-10T12:00:00.000Z')
      const session = makeSession(new Date(now.getTime() + HOUR))
      await repository.create(session)

      expect(await repository.findActiveByWebhookKeyHash(session.webhookKeyHash, now)).toEqual(
        session,
      )
      expect(
        await repository.findActiveByWebhookKeyHash(session.webhookKeyHash, session.expiresAt),
      ).toBeNull()
      expect(await repository.findActiveByWebhookKeyHash(randomUUID(), now)).toBeNull()
    })

    it('deletes a session with its contacts and messages only', async () => {
      const repository = new DrizzleSessionRepository(db)
      const contactRepository = new DrizzleContactRepository(db)
      const messageRepository = new DrizzleMessageRepository(db)
      const session = makeSession(new Date('2026-01-11T12:00:00.000Z'))
      const contact = makeContact({ sessionId: session.id })
      const message = makeMessage({ contactId: contact.id, sessionId: session.id })
      const otherContact = makeContact()
      await repository.create(session)
      await contactRepository.save(contact)
      await messageRepository.insertIfNew(message)
      await contactRepository.save(otherContact)

      await repository.deleteWithData(session.id)

      expect(await contactRepository.listBySession(session.id)).toEqual([])
      expect(await messageRepository.listByContact(session.id, contact.id)).toEqual([])
      expect(await contactRepository.listBySession(otherContact.sessionId)).toHaveLength(1)
    })

    it('deletes expired sessions and reports how many', async () => {
      const repository = new DrizzleSessionRepository(db)
      const contactRepository = new DrizzleContactRepository(db)
      const now = new Date('2030-01-10T12:00:00.000Z')
      const expired = makeSession(new Date(now.getTime() - HOUR))
      const active = makeSession(new Date(now.getTime() + HOUR))
      await repository.create(expired)
      await repository.create(active)
      await contactRepository.save(makeContact({ sessionId: expired.id }))
      await repository.deleteExpired(new Date(now.getTime() - 2 * HOUR))

      const removed = await repository.deleteExpired(now)

      expect(removed).toBe(1)
      expect(await contactRepository.listBySession(expired.id)).toEqual([])
      expect(await repository.findActiveByWebhookKeyHash(active.webhookKeyHash, now)).toEqual(
        active,
      )
    })
  })
})
