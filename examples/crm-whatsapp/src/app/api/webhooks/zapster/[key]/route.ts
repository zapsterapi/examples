import { getContainer } from '@/container'
import { parseWebhookEvent } from '@/infra/zapster/webhook-events'

interface RouteContext {
  params: Promise<{ key: string }>
}

/**
 * Receives events from the Zapster API. The work is two small database
 * writes, so it is done inline and the answer goes out quickly. A failure
 * answers 500, which makes the API deliver the event again; processing is
 * idempotent, so a repeated delivery is harmless.
 */
export async function POST(request: Request, context: RouteContext) {
  const { key } = await context.params
  const container = await getContainer()
  const sessionId = await container.resolveWebhookSession(key)

  if (!sessionId) {
    return Response.json({ error: 'unknown_webhook_key' }, { status: 404 })
  }

  const payload: unknown = await request.json().catch(() => undefined)
  const parsed = parseWebhookEvent(payload)

  if (parsed.kind === 'invalid') {
    return Response.json({ error: 'invalid_payload' }, { status: 400 })
  }

  if (parsed.kind === 'unsupported') {
    return Response.json({ status: 'ignored' })
  }

  try {
    return Response.json(await container.webhooks.process(sessionId, parsed.event))
  } catch {
    // No payload details in the log: they can hold phone numbers and messages.
    console.error(`[webhook] failed to process a ${parsed.event.type} event`)
    return Response.json({ error: 'processing_failed' }, { status: 500 })
  }
}
