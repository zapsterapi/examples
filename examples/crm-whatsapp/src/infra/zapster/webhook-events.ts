import { z } from 'zod'

import type { WebhookEvent, WebhookMessage } from '@/core/ports/webhook-processor'

/**
 * Validation of the webhook payloads the app understands.
 * Reference: https://developer.zapsterapi.com (Webhooks > Available events).
 *
 * Every event has the envelope `{ id, type, created_at, data }`. Only the
 * fields this app reads are validated. Unknown fields are dropped.
 */

const envelope = z.object({
  data: z.unknown(),
  type: z.string().min(1),
})

/** `recipient` of a message event: the conversation (a contact or a group). */
const recipient = z.object({
  id: z.string().min(1),
  name: z.string().nullish(),
  phone_number: z.string().nullish(),
  type: z.string().nullish(),
})

const messageData = z.object({
  content: z.object({ text: z.string().nullish() }).nullish(),
  id: z.string().min(1),
  origin: z.string().nullish(),
  recipient,
  sent_at: z.coerce.date(),
  type: z.string().min(1),
})

function toWebhookMessage(data: z.infer<typeof messageData>): WebhookMessage {
  return {
    contact: {
      id: data.recipient.id,
      name: data.recipient.name?.trim() || null,
      phoneNumber: data.recipient.phone_number || null,
    },
    id: data.id,
    isGroup: data.recipient.type === 'group',
    origin: data.origin ?? null,
    sentAt: data.sent_at,
    text: data.content?.text || null,
    type: data.type,
  }
}

export type ParsedWebhook =
  | { event: WebhookEvent; kind: 'event' }
  /** A valid event of a type the app does not handle. Acknowledge and skip. */
  | { kind: 'unsupported'; type: string }
  | { kind: 'invalid' }

export function parseWebhookEvent(payload: unknown): ParsedWebhook {
  const parsed = envelope.safeParse(payload)
  if (!parsed.success) return { kind: 'invalid' }

  const { data, type } = parsed.data

  if (type === 'message.received' || type === 'message.sent') {
    const message = messageData.safeParse(data)
    if (!message.success) return { kind: 'invalid' }

    return { event: { message: toWebhookMessage(message.data), type }, kind: 'event' }
  }

  return { kind: 'unsupported', type }
}
