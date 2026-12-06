import { randomUUID } from 'node:crypto'

import { beforeAll, describe, expect, it } from 'vitest'

import type { Message } from '@/core/entities/message'
import { makeContact } from '@/core/testing/factories'

import { connectDatabase, type Database } from './client'
import { DrizzleContactRepository } from './drizzle-contact-repository'
import { DrizzleMessageRepository } from './drizzle-message-repository'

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
})
