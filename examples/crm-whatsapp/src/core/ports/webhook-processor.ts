/** Message data shared by the message events, already validated. */
export interface WebhookMessage {
  contact: {
    id: string
    name: string | null
    phoneNumber: string | null
  }
  id: string
  /** True for group conversations, which this CRM ignores. */
  isGroup: boolean
  /** Only on sent messages: `zapsterapi` (sent through the API) or `whatsapp`. */
  origin: string | null
  sentAt: Date
  text: string | null
  type: string
}

export type WebhookEvent =
  | { message: WebhookMessage; type: 'message.received' }
  | { message: WebhookMessage; type: 'message.sent' }

export type WebhookEventType = WebhookEvent['type']

export interface WebhookResult {
  /** `ignored` covers duplicates and events this CRM does not use. */
  status: 'processed' | 'ignored'
}

export interface WebhookProcessor {
  process(sessionId: string, event: WebhookEvent): Promise<WebhookResult>
}

