import type { WebhookMessage } from '../ports/webhook-processor'
import { type RecordMessageDeps, type RecordMessageResult, recordMessage } from './record-message'

export type ReceiveMessageResult = RecordMessageResult | 'ignored'

/**
 * A contact wrote to the connected number. Creates the contact in the "New"
 * stage on the first message. Group conversations are ignored.
 */
export async function receiveMessage(
  deps: RecordMessageDeps,
  sessionId: string,
  message: WebhookMessage,
): Promise<ReceiveMessageResult> {
  if (message.isGroup) return 'ignored'

  return recordMessage(deps, {
    contact: message.contact,
    direction: 'inbound',
    id: message.id,
    sentAt: message.sentAt,
    sessionId,
    text: message.text,
    type: message.type,
  })
}
