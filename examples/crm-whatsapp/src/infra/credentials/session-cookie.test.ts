import { randomBytes, randomUUID } from 'node:crypto'

import { describe, expect, it } from 'vitest'

import { type ActiveSession, sealSession, unsealSession } from './session-cookie'

function makeSut() {
  const secret = randomBytes(32).toString('hex')
  const session: ActiveSession = {
    instanceId: `instance-${randomUUID()}`,
    instanceName: 'Support line',
    kind: 'active',
    sessionId: randomUUID(),
    token: `token-${randomUUID()}`,
    webhookId: randomUUID(),
  }
  const inOneHour = new Date(Date.now() + 60 * 60 * 1000)

  return { inOneHour, secret, session }
}

describe('session cookie', () => {
  it('round-trips a session', async () => {
    const { inOneHour, secret, session } = makeSut()

    const sealed = await sealSession(session, secret, inOneHour)

    expect(await unsealSession(sealed, secret)).toEqual(session)
  })

  it('does not expose the token in the cookie value', async () => {
    const { inOneHour, secret, session } = makeSut()

    const sealed = await sealSession(session, secret, inOneHour)

    expect(sealed).not.toContain(session.token)
    expect(Buffer.from(sealed, 'base64url').toString('latin1')).not.toContain(session.token)
  })

  it('rejects a cookie sealed with another secret', async () => {
    const { inOneHour, secret, session } = makeSut()
    const sealed = await sealSession(session, secret, inOneHour)

    expect(await unsealSession(sealed, randomBytes(32).toString('hex'))).toBeNull()
  })

  it('rejects an expired cookie', async () => {
    const { secret, session } = makeSut()
    const sealed = await sealSession(session, secret, new Date(Date.now() - 1000))

    expect(await unsealSession(sealed, secret)).toBeNull()
  })

  it('rejects a tampered or missing cookie', async () => {
    const { inOneHour, secret, session } = makeSut()
    const sealed = await sealSession(session, secret, inOneHour)

    expect(await unsealSession(`${sealed.slice(0, -2)}xx`, secret)).toBeNull()
    expect(await unsealSession(undefined, secret)).toBeNull()
    expect(await unsealSession('not-a-token', secret)).toBeNull()
  })
})
