import type {
  WebhookEvent,
  WebhookEventType,
  WebhookProcessor,
  WebhookResult,
} from '../ports/webhook-processor'
import { receiveMessage } from '../use-cases/receive-message'
import type { RecordMessageDeps } from '../use-cases/record-message'
import { recordSentMessage } from '../use-cases/record-sent-message'

type Handler<TType extends WebhookEventType> = (
  sessionId: string,
  event: Extract<WebhookEvent, { type: TType }>,
) => Promise<WebhookResult>

type HandlerMap = { [TType in WebhookEventType]: Handler<TType> }

function toResult(outcome: 'recorded' | 'duplicate' | 'ignored'): WebhookResult {
  return { status: outcome === 'recorded' ? 'processed' : 'ignored' }
}

/**
 * Routes each event type to its handler. To support a new event: add it to
 * `WebhookEvent`, parse it in the infra layer and add one entry here.
 */
export function createWebhookProcessor(deps: RecordMessageDeps): WebhookProcessor {
  const handlers: HandlerMap = {
    'message.received': async (sessionId, event) =>
      toResult(await receiveMessage(deps, sessionId, event.message)),
    'message.sent': async (sessionId, event) =>
      toResult(await recordSentMessage(deps, sessionId, event.message)),
  }

  return {
    process(sessionId, event) {
      const handler = handlers[event.type] as Handler<typeof event.type>
      return handler(sessionId, event)
    },
  }
}

/** Event types the app subscribes to when it registers a webhook. */
export const HANDLED_EVENT_TYPES: WebhookEventType[] = ['message.received', 'message.sent']
