import { randomUUID } from 'node:crypto'

import { describe, expect, it } from 'vitest'

import { makeWebhookMessage } from '../testing/factories'
import {
  InMemoryContactRepository,
  InMemoryMessageRepository,
} from '../testing/in-memory-repositories'
import { receiveMessage } from './receive-message'

function makeSut() {
  const contacts = new InMemoryContactRepository()
  const messages = new InMemoryMessageRepository()
  const sessionId = randomUUID()

  return {
    contacts,
    messages,
    receive: (message = makeWebhookMessage()) =>
      receiveMessage({ contacts, messages }, sessionId, message),
    sessionId,
  }
}

describe('receiveMessage', () => {
  it('creates the contact in the new stage on the first message', async () => {
    const { contacts, messages, receive, sessionId } = makeSut()
    const message = makeWebhookMessage()

    const result = await receive(message)

    const contact = await contacts.findById(sessionId, message.contact.id)
    expect(result).toBe('recorded')
    expect(contact).toMatchObject({
      lastInboundAt: message.sentAt,
      lastMessagePreview: message.text,
      name: message.contact.name,
      phoneNumber: message.contact.phoneNumber,
      stage: 'new',
    })
    expect(await messages.listByContact(sessionId, message.contact.id)).toHaveLength(1)
  })

  it('stores a repeated delivery only once', async () => {
    const { messages, receive, sessionId } = makeSut()
    const message = makeWebhookMessage()

    await receive(message)
    const result = await receive(message)

    expect(result).toBe('duplicate')
    expect(await messages.listByContact(sessionId, message.contact.id)).toHaveLength(1)
  })

  it('keeps the stage when a known contact writes again', async () => {
    const { contacts, receive, sessionId } = makeSut()
    const first = makeWebhookMessage()
    await receive(first)
    await contacts.updateStage(sessionId, first.contact.id, 'negotiating')

    await receive(makeWebhookMessage({ contact: first.contact }))

    expect((await contacts.findById(sessionId, first.contact.id))?.stage).toBe('negotiating')
  })

  it('keeps the newest preview when an older message arrives late', async () => {
    const { contacts, receive, sessionId } = makeSut()
    const newer = makeWebhookMessage({ sentAt: new Date('2026-01-10T12:05:00.000Z') })
    const older = makeWebhookMessage({
      contact: newer.contact,
      sentAt: new Date('2026-01-10T12:00:00.000Z'),
    })

    await receive(newer)
    await receive(older)

    const contact = await contacts.findById(sessionId, newer.contact.id)
    expect(contact?.lastMessagePreview).toBe(newer.text)
    expect(contact?.lastMessageAt).toEqual(newer.sentAt)
  })

  it('keeps the known name when a message arrives without one', async () => {
    const { contacts, receive, sessionId } = makeSut()
    const first = makeWebhookMessage()
    await receive(first)

    await receive(makeWebhookMessage({ contact: { ...first.contact, name: null } }))

    expect((await contacts.findById(sessionId, first.contact.id))?.name).toBe(first.contact.name)
  })

  it('describes media without a caption by its type', async () => {
    const { contacts, receive, sessionId } = makeSut()
    const message = makeWebhookMessage({ text: null, type: 'image' })

    await receive(message)

    const contact = await contacts.findById(sessionId, message.contact.id)
    expect(contact?.lastMessagePreview).toBe('[image]')
  })

  it('ignores group conversations', async () => {
    const { contacts, receive, sessionId } = makeSut()

    const result = await receive(makeWebhookMessage({ isGroup: true }))

    expect(result).toBe('ignored')
    expect(await contacts.listBySession(sessionId)).toHaveLength(0)
  })

  it('isolates contacts by session', async () => {
    const { contacts, receive } = makeSut()
    const message = makeWebhookMessage()

    await receive(message)

    expect(await contacts.findById(randomUUID(), message.contact.id)).toBeNull()
  })
})
