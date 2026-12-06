import type { Contact } from '@/core/entities/contact'
import type { Message } from '@/core/entities/message'
import type { CredentialsProvider } from '@/core/ports/credentials-provider'
import type { WebhookProcessor } from '@/core/ports/webhook-processor'
import { moveContact, type MoveContactInput } from '@/core/use-cases/move-contact'
import { sendReply, type SendReplyInput } from '@/core/use-cases/send-reply'
import { createWebhookProcessor } from '@/core/webhook/create-webhook-processor'
import { type AppMode, type Env, getEnv } from '@/infra/config/env'
import {
  EnvCredentialsProvider,
  SELF_HOSTED_SESSION_ID,
} from '@/infra/credentials/env-credentials-provider'
import { webhookKeysMatch } from '@/infra/credentials/webhook-key'
import { connectDatabase } from '@/infra/db/client'
import { DrizzleContactRepository } from '@/infra/db/drizzle-contact-repository'
import { DrizzleMessageRepository } from '@/infra/db/drizzle-message-repository'
import { getClientHeaders } from '@/infra/telemetry/telemetry'
import { createZapsterHttpClient } from '@/infra/zapster/http-client'
import { ZapsterMessagingGateway } from '@/infra/zapster/zapster-messaging-gateway'

/**
 * Composition root: the only place that knows which adapter implements which
 * port. Routes and server actions talk to this object and nothing else.
 */
export interface Container {
  credentials: CredentialsProvider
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

async function buildContainer(env: Env): Promise<Container> {
  const db = await connectDatabase(env)
  const contacts = new DrizzleContactRepository(db)
  const messages = new DrizzleMessageRepository(db)
  const request = createZapsterHttpClient({
    apiUrl: env.zapster.apiUrl,
    clientHeaders: getClientHeaders(env.telemetry),
  })
  const gateway = new ZapsterMessagingGateway(request)

  if (env.mode !== 'self-hosted' || !env.zapster.token || !env.zapster.instanceId) {
    throw new Error(
      'Demo mode is not available yet. Set ZAPSTER_API_TOKEN and ZAPSTER_INSTANCE_ID.',
    )
  }

  const webhookKey = env.webhookKey ?? ''

  return {
    credentials: new EnvCredentialsProvider({
      instanceId: env.zapster.instanceId,
      token: env.zapster.token,
    }),
    getContact: (sessionId, contactId) => contacts.findById(sessionId, contactId),
    listContacts: (sessionId) => contacts.listBySession(sessionId),
    listMessages: (sessionId, contactId) => messages.listByContact(sessionId, contactId),
    mode: env.mode,
    moveContact: (input) => moveContact({ contacts }, input),
    replyOnly: false,
    resolveWebhookSession: async (key) =>
      webhookKeysMatch(key, webhookKey) ? SELF_HOSTED_SESSION_ID : null,
    sendReply: (input) =>
      sendReply(
        { contacts, gateway, messages, now: () => new Date(), replyOnly: false },
        input,
      ),
    webhooks: createWebhookProcessor({ contacts, messages }),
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
