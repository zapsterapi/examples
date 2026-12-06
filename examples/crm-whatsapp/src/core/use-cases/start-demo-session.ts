import { DEMO_SESSION_TTL_MS } from '../entities/demo-session'
import type { InstanceGateway } from '../ports/instance-gateway'
import type { SessionRepository } from '../ports/session-repository'

export interface StartDemoSessionDeps {
  /** Public base URL of the app, without a trailing slash. */
  appUrl: string
  /** Event types the webhook subscribes to. Only what the app handles. */
  events: string[]
  gateway: InstanceGateway
  hashWebhookKey: (key: string) => string
  newId: () => string
  /** A long random value that becomes part of the webhook URL. */
  newWebhookKey: () => string
  now: () => Date
  sessions: SessionRepository
}

export interface StartDemoSessionInput {
  instanceId: string
  token: string
}

export interface StartedDemoSession {
  expiresAt: Date
  sessionId: string
  webhookId: string
}

export const DEMO_WEBHOOK_NAME = 'crm-whatsapp example (demo session)'

/**
 * Connects a demo visitor to one of their instances. It registers a webhook
 * of its own, with a URL that only this session knows, and never touches the
 * webhooks the visitor already has.
 */
export async function startDemoSession(
  deps: StartDemoSessionDeps,
  input: StartDemoSessionInput,
): Promise<StartedDemoSession> {
  const now = deps.now()
  const sessionId = deps.newId()
  const webhookKey = deps.newWebhookKey()
  const expiresAt = new Date(now.getTime() + DEMO_SESSION_TTL_MS)

  // The session row goes first, so the first delivery already finds it.
  await deps.sessions.create({
    createdAt: now,
    expiresAt,
    id: sessionId,
    webhookKeyHash: deps.hashWebhookKey(webhookKey),
  })

  try {
    const webhookId = await deps.gateway.createWebhook(input.token, {
      events: deps.events,
      instanceId: input.instanceId,
      name: DEMO_WEBHOOK_NAME,
      url: `${deps.appUrl}/api/webhooks/zapster/${webhookKey}`,
    })

    return { expiresAt, sessionId, webhookId }
  } catch (error) {
    await deps.sessions.deleteWithData(sessionId)
    throw error
  }
}
