import 'server-only'

import type { Credentials } from '@/core/entities/credentials'
import type { CredentialsProvider } from '@/core/ports/credentials-provider'

import type { SessionStore } from './session-store'

/** Demo mode: the credentials come from the encrypted session cookie. */
export class SessionCredentialsProvider implements CredentialsProvider {
  constructor(private readonly store: SessionStore) {}

  async getCredentials(): Promise<Credentials | null> {
    const session = await this.store.read()

    if (session?.kind !== 'active') return null

    return {
      instanceId: session.instanceId,
      sessionId: session.sessionId,
      token: session.token,
    }
  }
}
