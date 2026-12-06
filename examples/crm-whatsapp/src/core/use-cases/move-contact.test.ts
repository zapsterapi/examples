import { randomUUID } from 'node:crypto'

import { describe, expect, it } from 'vitest'

import { makeContact } from '../testing/factories'
import { InMemoryContactRepository } from '../testing/in-memory-repositories'
import { moveContact } from './move-contact'

async function makeSut() {
  const contacts = new InMemoryContactRepository()
  const contact = makeContact()
  await contacts.save(contact)

  return { contact, contacts }
}

describe('moveContact', () => {
  it('moves the contact to the requested stage', async () => {
    const { contact, contacts } = await makeSut()

    await moveContact(
      { contacts },
      { contactId: contact.id, sessionId: contact.sessionId, stage: 'closed' },
    )

    expect((await contacts.findById(contact.sessionId, contact.id))?.stage).toBe('closed')
  })

  it('rejects an unknown stage', async () => {
    const { contact, contacts } = await makeSut()

    await expect(
      moveContact(
        { contacts },
        { contactId: contact.id, sessionId: contact.sessionId, stage: 'archived' },
      ),
    ).rejects.toMatchObject({ code: 'invalid_stage' })
  })

  it('rejects a contact from another session', async () => {
    const { contact, contacts } = await makeSut()

    await expect(
      moveContact({ contacts }, { contactId: contact.id, sessionId: randomUUID(), stage: 'closed' }),
    ).rejects.toMatchObject({ code: 'contact_not_found' })
  })
})
