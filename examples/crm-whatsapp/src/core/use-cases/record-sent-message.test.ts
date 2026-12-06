import { randomUUID } from 'node:crypto'

import { describe, expect, it } from 'vitest'

import { makeWebhookMessage } from '../testing/factories'
import {
  InMemoryContactRepository,
  InMemoryMessageRepository,
} from '../testing/in-memory-repositories'
import { receiveMessage } from './receive-message'
import { recordSentMessage } from './record-sent-message'

function makeSut() {
  const deps = {
    contacts: new InMemoryContactRepository(),
    messages: new InMemoryMessageRepository(),
  }

  return { ...deps, deps, sessionId: randomUUID() }
}

describe('recordSentMessage', () => {
  it('records a message typed on the phone as outbound', async () => {
    const { deps, messages, sessionId } = makeSut()
    const inbound = makeWebhookMessage()
    await receiveMessage(deps, sessionId, inbound)
    const sent = makeWebhookMessage({ contact: inbound.contact, origin: 'whatsapp' })

    const result = await recordSentMessage(deps, sessionId, sent)

    const stored = await messages.listByContact(sessionId, inbound.contact.id)
    expect(result).toBe('recorded')
    expect(stored.map((message) => message.direction)).toEqual(['inbound', 'outbound'])
  })

  it('does not mark the contact as having written first', async () => {
    const { contacts, deps, sessionId } = makeSut()
    const sent = makeWebhookMessage({ origin: 'whatsapp' })

    await recordSentMessage(deps, sessionId, sent)

    expect((await contacts.findById(sessionId, sent.contact.id))?.lastInboundAt).toBeNull()
  })

  it('skips messages sent through the API', async () => {
    const { deps, messages, sessionId } = makeSut()
    const sent = makeWebhookMessage({ origin: 'zapsterapi' })

    const result = await recordSentMessage(deps, sessionId, sent)

    expect(result).toBe('ignored')
    expect(messages.items.size).toBe(0)
  })

  it('ignores group conversations', async () => {
    const { deps, sessionId } = makeSut()

    const result = await recordSentMessage(
      deps,
      sessionId,
      makeWebhookMessage({ isGroup: true, origin: 'whatsapp' }),
    )

    expect(result).toBe('ignored')
  })
})
