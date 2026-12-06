import { createHash, randomUUID } from 'node:crypto'

import { describe, expect, it, vi } from 'vitest'

import { DEMO_SESSION_TTL_MS } from '../entities/demo-session'
import type { InstanceGateway } from '../ports/instance-gateway'
import { makeContact } from '../testing/factories'
import {
  InMemoryContactRepository,
  InMemoryMessageRepository,
  InMemorySessionRepository,
} from '../testing/in-memory-repositories'
import { cleanupExpiredSessions } from './cleanup-expired-sessions'
import { endDemoSession } from './end-demo-session'
import { DEMO_WEBHOOK_NAME, startDemoSession } from './start-demo-session'

const APP_URL = 'https://crm.example.test'
const EVENTS = ['message.received', 'message.sent']

function makeSut() {
  const contacts = new InMemoryContactRepository()
  const messages = new InMemoryMessageRepository()
  const sessions = new InMemorySessionRepository(contacts, messages)
  const webhookId = randomUUID()
  const webhookKey = randomUUID()
  const sessionId = randomUUID()
  const token = `token-${randomUUID()}`
  const instanceId = `instance-${randomUUID()}`
  let now = new Date('2026-01-10T12:00:00.000Z')
  const gateway = {
    createWebhook: vi.fn<InstanceGateway['createWebhook']>().mockResolvedValue(webhookId),
    deleteWebhook: vi.fn<InstanceGateway['deleteWebhook']>().mockResolvedValue(),
    listInstances: vi.fn<InstanceGateway['listInstances']>(),
  }
  const hashWebhookKey = (key: string) => createHash('sha256').update(key).digest('hex')

  return {
    advance: (milliseconds: number) => {
      now = new Date(now.getTime() + milliseconds)
    },
    contacts,
    gateway,
    hashWebhookKey,
    instanceId,
    now: () => now,
    sessionId,
    sessions,
    start: () =>
      startDemoSession(
        {
          appUrl: APP_URL,
          events: EVENTS,
          gateway,
          hashWebhookKey,
          newId: () => sessionId,
          newWebhookKey: () => webhookKey,
          now: () => now,
          sessions,
        },
        { instanceId, token },
      ),
    token,
    webhookId,
    webhookKey,
  }
}

describe('startDemoSession', () => {
  it('registers a webhook of its own for the handled events', async () => {
    const { gateway, instanceId, start, token, webhookKey } = makeSut()

    await start()

    expect(gateway.createWebhook).toHaveBeenCalledWith(token, {
      events: EVENTS,
      instanceId,
      name: DEMO_WEBHOOK_NAME,
      url: `${APP_URL}/api/webhooks/zapster/${webhookKey}`,
    })
  })

  it('stores the session with a hashed key and a 24 hour expiry, without the token', async () => {
    const sut = makeSut()

    const started = await sut.start()

    const stored = sut.sessions.items.get(sut.sessionId)
    expect(started).toEqual({
      expiresAt: new Date(sut.now().getTime() + DEMO_SESSION_TTL_MS),
      sessionId: sut.sessionId,
      webhookId: sut.webhookId,
    })
    expect(stored?.webhookKeyHash).toBe(sut.hashWebhookKey(sut.webhookKey))
    expect(JSON.stringify(stored)).not.toContain(sut.token)
    expect(JSON.stringify(stored)).not.toContain(sut.webhookKey)
  })

  it('resolves the session by its webhook key until it expires', async () => {
    const sut = makeSut()
    await sut.start()
    const hash = sut.hashWebhookKey(sut.webhookKey)

    expect(await sut.sessions.findActiveByWebhookKeyHash(hash, sut.now())).not.toBeNull()
    sut.advance(DEMO_SESSION_TTL_MS)
    expect(await sut.sessions.findActiveByWebhookKeyHash(hash, sut.now())).toBeNull()
  })

  it('removes the session when the webhook cannot be created', async () => {
    const { gateway, sessions, start } = makeSut()
    gateway.createWebhook.mockRejectedValue(new Error('refused'))

    await expect(start()).rejects.toThrow('refused')
    expect(sessions.items.size).toBe(0)
  })
})

describe('endDemoSession', () => {
  it('removes the webhook it created and the data of the session', async () => {
    const sut = makeSut()
    await sut.start()
    await sut.contacts.save(makeContact({ sessionId: sut.sessionId }))
    const other = makeContact()
    await sut.contacts.save(other)

    const result = await endDemoSession(sut, {
      instanceId: sut.instanceId,
      sessionId: sut.sessionId,
      token: sut.token,
      webhookId: sut.webhookId,
    })

    expect(result).toEqual({ webhookRemoved: true })
    expect(sut.gateway.deleteWebhook).toHaveBeenCalledWith(sut.token, {
      instanceId: sut.instanceId,
      webhookId: sut.webhookId,
    })
    expect(sut.sessions.items.size).toBe(0)
    expect(await sut.contacts.listBySession(sut.sessionId)).toHaveLength(0)
    expect(await sut.contacts.listBySession(other.sessionId)).toHaveLength(1)
  })

  it('still deletes the local data when the API call fails', async () => {
    const sut = makeSut()
    await sut.start()
    await sut.contacts.save(makeContact({ sessionId: sut.sessionId }))
    sut.gateway.deleteWebhook.mockRejectedValue(new Error('api down'))

    const result = await endDemoSession(sut, {
      instanceId: sut.instanceId,
      sessionId: sut.sessionId,
      token: sut.token,
      webhookId: sut.webhookId,
    })

    expect(result).toEqual({ webhookRemoved: false })
    expect(await sut.contacts.listBySession(sut.sessionId)).toHaveLength(0)
  })
})

describe('cleanupExpiredSessions', () => {
  it('deletes expired sessions with their data and keeps the active ones', async () => {
    const sut = makeSut()
    await sut.start()
    await sut.contacts.save(makeContact({ sessionId: sut.sessionId }))
    const active = makeContact()
    await sut.sessions.create({
      createdAt: sut.now(),
      expiresAt: new Date(sut.now().getTime() + 2 * DEMO_SESSION_TTL_MS),
      id: active.sessionId,
      webhookKeyHash: randomUUID(),
    })
    await sut.contacts.save(active)
    sut.advance(DEMO_SESSION_TTL_MS + 1)

    const removed = await cleanupExpiredSessions(sut)

    expect(removed).toBe(1)
    expect(await sut.contacts.listBySession(sut.sessionId)).toHaveLength(0)
    expect(await sut.contacts.listBySession(active.sessionId)).toHaveLength(1)
  })
})
