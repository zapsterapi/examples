import type { InstanceGateway } from '../ports/instance-gateway'
import type { SessionRepository } from '../ports/session-repository'

export interface EndDemoSessionDeps {
  gateway: InstanceGateway
  sessions: SessionRepository
}

export interface EndDemoSessionInput {
  instanceId: string
  sessionId: string
  token: string
  webhookId: string
}

export interface EndDemoSessionResult {
  /** False when the API call failed and the webhook may still exist. */
  webhookRemoved: boolean
}

/**
 * Signs a demo visitor out: removes the webhook this session created and
 * deletes everything stored for it. Local data is deleted even when the API
 * call fails, so a sign out never leaves conversations behind.
 */
export async function endDemoSession(
  deps: EndDemoSessionDeps,
  input: EndDemoSessionInput,
): Promise<EndDemoSessionResult> {
  let webhookRemoved = true

  try {
    await deps.gateway.deleteWebhook(input.token, {
      instanceId: input.instanceId,
      webhookId: input.webhookId,
    })
  } catch {
    webhookRemoved = false
  }

  await deps.sessions.deleteWithData(input.sessionId)

  return { webhookRemoved }
}
