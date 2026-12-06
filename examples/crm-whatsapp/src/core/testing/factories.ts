import { randomUUID } from 'node:crypto'

import type { Contact } from '../entities/contact'
import type { Credentials } from '../entities/credentials'
import type { WebhookMessage } from '../ports/webhook-processor'

/** Fake numbers in a range that is clearly not real: +55 11 90000-0000. */
export function fakePhoneNumber(): string {
  const suffix = Math.floor(Math.random() * 10_000)
    .toString()
    .padStart(4, '0')

  return `55119000${suffix}`
}

export function makeWebhookMessage(overrides: Partial<WebhookMessage> = {}): WebhookMessage {
  const phoneNumber = fakePhoneNumber()

  return {
    contact: { id: phoneNumber, name: `Test Contact ${phoneNumber.slice(-4)}`, phoneNumber },
    id: randomUUID(),
    isGroup: false,
    origin: null,
    sentAt: new Date('2026-01-10T12:00:00.000Z'),
    text: `hello ${randomUUID()}`,
    type: 'text',
    ...overrides,
  }
}

export function makeContact(overrides: Partial<Contact> = {}): Contact {
  const phoneNumber = fakePhoneNumber()
  const at = new Date('2026-01-10T12:00:00.000Z')

  return {
    createdAt: at,
    id: phoneNumber,
    lastInboundAt: at,
    lastMessageAt: at,
    lastMessagePreview: 'hello',
    name: `Test Contact ${phoneNumber.slice(-4)}`,
    phoneNumber,
    sessionId: randomUUID(),
    stage: 'new',
    ...overrides,
  }
}

export function makeCredentials(overrides: Partial<Credentials> = {}): Credentials {
  return {
    instanceId: `instance-${randomUUID()}`,
    sessionId: randomUUID(),
    token: `token-${randomUUID()}`,
    ...overrides,
  }
}
