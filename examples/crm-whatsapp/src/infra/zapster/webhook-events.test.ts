import { describe, expect, it } from 'vitest'

import { parseWebhookEvent } from './webhook-events'

/** Shape taken from the documented `message.received` example, with fake data. */
function makePayload(overrides: Record<string, unknown> = {}, data: Record<string, unknown> = {}) {
  return {
    created_at: '2026-01-10T12:00:01.420Z',
    data: {
      content: { text: 'Hello there' },
      id: '3AAB000000000000TEST',
      recipient: {
        id: '5511900000001',
        name: 'Test Contact',
        phone_number: '5511900000001',
        profile_picture: null,
        type: 'chat',
      },
      sender: { id: '5511900000001', name: 'Test Contact' },
      sent_at: '2026-01-10T12:00:00.000Z',
      type: 'text',
      ...data,
    },
    id: 'evt-test-1',
    type: 'message.received',
    ...overrides,
  }
}

describe('parseWebhookEvent', () => {
  it('parses a received text message', () => {
    expect(parseWebhookEvent(makePayload())).toEqual({
      event: {
        message: {
          contact: { id: '5511900000001', name: 'Test Contact', phoneNumber: '5511900000001' },
          id: '3AAB000000000000TEST',
          isGroup: false,
          origin: null,
          sentAt: new Date('2026-01-10T12:00:00.000Z'),
          text: 'Hello there',
          type: 'text',
        },
        type: 'message.received',
      },
      kind: 'event',
    })
  })

  it('parses a sent message with its origin', () => {
    const parsed = parseWebhookEvent(makePayload({ type: 'message.sent' }, { origin: 'whatsapp' }))

    expect(parsed).toMatchObject({
      event: { message: { origin: 'whatsapp' }, type: 'message.sent' },
      kind: 'event',
    })
  })

  it('accepts a contact without name and phone number', () => {
    const parsed = parseWebhookEvent(
      makePayload({}, { recipient: { id: '137585536053271', type: 'chat' } }),
    )

    expect(parsed).toMatchObject({
      event: { message: { contact: { id: '137585536053271', name: null, phoneNumber: null } } },
    })
  })

  it('treats media without a caption as a message without text', () => {
    const parsed = parseWebhookEvent(
      makePayload({}, { content: { media: { url: 'https://files.example.test/a' }, text: '' }, type: 'audio' }),
    )

    expect(parsed).toMatchObject({ event: { message: { text: null, type: 'audio' } } })
  })

  it('flags group conversations', () => {
    const parsed = parseWebhookEvent(
      makePayload({}, { recipient: { id: '123456789987654321', type: 'group' } }),
    )

    expect(parsed).toMatchObject({ event: { message: { isGroup: true } } })
  })

  it('reports an event type the app does not handle', () => {
    expect(parseWebhookEvent(makePayload({ type: 'message.read' }))).toEqual({
      kind: 'unsupported',
      type: 'message.read',
    })
  })

  it('rejects a message without an id', () => {
    expect(parseWebhookEvent(makePayload({}, { id: undefined }))).toEqual({ kind: 'invalid' })
  })

  it('rejects a payload that is not an event', () => {
    expect(parseWebhookEvent('nope')).toEqual({ kind: 'invalid' })
    expect(parseWebhookEvent({ data: {} })).toEqual({ kind: 'invalid' })
  })
})
