import { randomBytes } from 'node:crypto'

import { describe, expect, it } from 'vitest'

import { hashWebhookKey, webhookKeysMatch } from './webhook-key'

describe('webhook key', () => {
  it('matches the same key and rejects any other', () => {
    const key = randomBytes(32).toString('hex')

    expect(webhookKeysMatch(key, key)).toBe(true)
    expect(webhookKeysMatch(`${key}x`, key)).toBe(false)
    expect(webhookKeysMatch('', key)).toBe(false)
  })

  it('hashes the key without keeping it readable', () => {
    const key = randomBytes(32).toString('hex')

    expect(hashWebhookKey(key)).toMatch(/^[0-9a-f]{64}$/)
    expect(hashWebhookKey(key)).toBe(hashWebhookKey(key))
    expect(hashWebhookKey(key)).not.toContain(key)
  })
})
