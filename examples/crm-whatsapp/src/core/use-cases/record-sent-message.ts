import type { WebhookMessage } from '../ports/webhook-processor'
import { type RecordMessageDeps, type RecordMessageResult, recordMessage } from './record-message'

export type RecordSentMessageResult = RecordMessageResult | 'ignored'

/** Origin of a message sent through the Zapster API. */
const API_ORIGIN = 'zapsterapi'

/**
 * A message left the connected number. Only messages typed on the phone (or
 * on another WhatsApp client) are recorded here, so the conversation stays
 * complete. Messages sent through the API are skipped: this app already
 * stored its own replies in `sendReply`, and the documentation does not state
 * that the id returned by the send endpoint matches the id of this event, so
 * recording both could show the same reply twice.
 */
export async function recordSentMessage(
  deps: RecordMessageDeps,
  sessionId: string,
  message: WebhookMessage,
): Promise<RecordSentMessageResult> {
  if (message.isGroup || message.origin === API_ORIGIN) return 'ignored'

  return recordMessage(deps, {
    contact: message.contact,
    direction: 'outbound',
    id: message.id,
    sentAt: message.sentAt,
    sessionId,
    text: message.text,
    type: message.type,
  })
}
