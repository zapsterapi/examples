import 'server-only'

import { randomBytes, randomUUID } from 'node:crypto'

import type { Contact } from '@/core/entities/contact'
import type { InstancePage } from '@/core/entities/instance'
import type { Message } from '@/core/entities/message'
import type { CredentialsProvider } from '@/core/ports/credentials-provider'
import type { WebhookProcessor } from '@/core/ports/webhook-processor'
import { cleanupExpiredSessions } from '@/core/use-cases/cleanup-expired-sessions'
import {
  endDemoSession,
  type EndDemoSessionInput,
  type EndDemoSessionResult,
} from '@/core/use-cases/end-demo-session'
import { moveContact, type MoveContactInput } from '@/core/use-cases/move-contact'
import { sendReply, type SendReplyInput } from '@/core/use-cases/send-reply'
import {
  startDemoSession,
  type StartDemoSessionInput,
  type StartedDemoSession,
} from '@/core/use-cases/start-demo-session'
import {
  createWebhookProcessor,
  HANDLED_EVENT_TYPES,
} from '@/core/webhook/create-webhook-processor'
import { getEnv } from '@/infra/config/env'
import type { AppMode, Env } from '@/infra/config/types'
import {
  EnvCredentialsProvider,
  SELF_HOSTED_SESSION_ID,
} from '@/infra/credentials/env-credentials-provider'
import { SessionCredentialsProvider } from '@/infra/credentials/session-credentials-provider'
import { SessionStore } from '@/infra/credentials/session-store'
import { hashWebhookKey, webhookKeysMatch } from '@/infra/credentials/webhook-key'
import { connectDatabase } from '@/infra/db/client'
import { DrizzleContactRepository } from '@/infra/db/drizzle-contact-repository'
import { DrizzleMessageRepository } from '@/infra/db/drizzle-message-repository'
import { DrizzleSessionRepository } from '@/infra/db/drizzle-session-repository'
import { getClientHeaders } from '@/infra/telemetry/telemetry'
import { createZapsterHttpClient } from '@/infra/zapster/http-client'
import { ZapsterInstanceGateway } from '@/infra/zapster/zapster-instance-gateway'
import { ZapsterMessagingGateway } from '@/infra/zapster/zapster-messaging-gateway'

/** What only exists in demo mode. */
export interface DemoServices {
  /** True when `APP_URL` cannot receive webhooks from the internet. */
  appUrlIsLocal: boolean
  cleanupExpiredSessions(): Promise<number>
  endSession(input: EndDemoSessionInput): Promise<EndDemoSessionResult>
  listInstances(token: string, page: number): Promise<InstancePage>
  sessionStore: SessionStore
  startSession(input: StartDemoSessionInput): Promise<StartedDemoSession>
}

/**
 * Composition root: the only place that knows which adapter implements which
 * port. Routes and server actions talk to this object and nothing else.
 */
export interface Container {
  credentials: CredentialsProvider
  /** Null in self-hosted mode. */
  demo: DemoServices | null
  getContact(sessionId: string, contactId: string): Promise<Contact | null>
  listContacts(sessionId: string): Promise<Contact[]>
  listMessages(sessionId: string, contactId: string): Promise<Message[]>
  mode: AppMode
  moveContact(input: MoveContactInput): Promise<void>
  /** When true, replies are only allowed to contacts who wrote first. */
  replyOnly: boolean
  /** Maps the key of a webhook URL to its session. Null when the key is unknown. */
  resolveWebhookSession(key: string): Promise<string | null>
  sendReply(input: SendReplyInput): Promise<void>
  webhooks: WebhookProcessor
}

const DEVELOPMENT_SESSION_SECRET = 'development-only-session-secret-do-not-use-in-production'

function resolveSessionSecret(env: Env): string {
  if (env.sessionSecret) return env.sessionSecret

  if (env.isProduction) {
    throw new Error('SESSION_SECRET is required in production when the app runs in demo mode.')
  }

  console.warn(
    '[crm-whatsapp] SESSION_SECRET is not set. Using a development default. Set it before deploying.',
  )

  return DEVELOPMENT_SESSION_SECRET
}

function isLocalUrl(url: string): boolean {
  const { hostname, protocol } = new URL(url)

  return protocol !== 'https:' || hostname === 'localhost' || hostname === '127.0.0.1'
}

async function buildContainer(env: Env): Promise<Container> {
  const db = await connectDatabase(env)
  const contacts = new DrizzleContactRepository(db)
  const messages = new DrizzleMessageRepository(db)
  const request = createZapsterHttpClient({
    apiUrl: env.zapster.apiUrl,
    clientHeaders: getClientHeaders(env.telemetry),
  })
  const gateway = new ZapsterMessagingGateway(request)
  const now = () => new Date()

  const shared = {
    getContact: (sessionId: string, contactId: string) => contacts.findById(sessionId, contactId),
    listContacts: (sessionId: string) => contacts.listBySession(sessionId),
    listMessages: (sessionId: string, contactId: string) =>
      messages.listByContact(sessionId, contactId),
    mode: env.mode,
    moveContact: (input: MoveContactInput) => moveContact({ contacts }, input),
    webhooks: createWebhookProcessor({ contacts, messages }),
  }

  if (env.mode === 'self-hosted' && env.zapster.token && env.zapster.instanceId) {
    const webhookKey = env.webhookKey ?? ''

    return {
      ...shared,
      credentials: new EnvCredentialsProvider({
        instanceId: env.zapster.instanceId,
        token: env.zapster.token,
      }),
      demo: null,
      replyOnly: false,
      resolveWebhookSession: async (key) =>
        webhookKeysMatch(key, webhookKey) ? SELF_HOSTED_SESSION_ID : null,
      sendReply: (input) =>
        sendReply({ contacts, gateway, messages, now, replyOnly: false }, input),
    }
  }

  const sessions = new DrizzleSessionRepository(db)
  const instances = new ZapsterInstanceGateway(request)
  const sessionStore = new SessionStore({
    secret: resolveSessionSecret(env),
    secure: env.isProduction || env.appUrl.startsWith('https://'),
  })

  return {
    ...shared,
    credentials: new SessionCredentialsProvider(sessionStore),
    demo: {
      appUrlIsLocal: isLocalUrl(env.appUrl),
      cleanupExpiredSessions: () => cleanupExpiredSessions({ now, sessions }),
      endSession: (input) => endDemoSession({ gateway: instances, sessions }, input),
      listInstances: (token, page) => instances.listInstances(token, page),
      sessionStore,
      startSession: (input) =>
        startDemoSession(
          {
            appUrl: env.appUrl,
            events: HANDLED_EVENT_TYPES,
            gateway: instances,
            hashWebhookKey,
            newId: randomUUID,
            newWebhookKey: () => randomBytes(32).toString('hex'),
            now,
            sessions,
          },
          input,
        ),
    },
    // The public demo never starts a conversation.
    replyOnly: true,
    resolveWebhookSession: async (key) =>
      (await sessions.findActiveByWebhookKeyHash(hashWebhookKey(key), now()))?.id ?? null,
    sendReply: (input) => sendReply({ contacts, gateway, messages, now, replyOnly: true }, input),
  }
}

/**
 * The container holds the database connection, so it is created once per
 * process. `globalThis` keeps it across hot reloads in development.
 */
const globalStore = globalThis as typeof globalThis & { __crmContainer?: Promise<Container> }

export function getContainer(): Promise<Container> {
  globalStore.__crmContainer ??= buildContainer(getEnv()).catch((error: unknown) => {
    globalStore.__crmContainer = undefined
    throw error
  })

  return globalStore.__crmContainer
}
