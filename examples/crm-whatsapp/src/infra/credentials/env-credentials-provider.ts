import 'server-only'

import type { Credentials } from '@/core/entities/credentials'
import type { CredentialsProvider } from '@/core/ports/credentials-provider'

/** Session id of the single tenant in self-hosted mode. */
export const SELF_HOSTED_SESSION_ID = 'self-hosted'

/** Self-hosted mode: the credentials come from the environment. */
export class EnvCredentialsProvider implements CredentialsProvider {
  constructor(private readonly config: { instanceId: string; token: string }) {}

  async getCredentials(): Promise<Credentials> {
    return {
      instanceId: this.config.instanceId,
      sessionId: SELF_HOSTED_SESSION_ID,
      token: this.config.token,
    }
  }
}
