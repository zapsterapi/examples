import 'server-only'

import { z } from 'zod'

import type { InstancePage } from '@/core/entities/instance'
import type {
  CreateWebhookInput,
  InstanceGateway,
  WebhookRef,
} from '@/core/ports/instance-gateway'

import { ZapsterApiError, type ZapsterHttpClient } from './http-client'

/** Response of `GET /wa/instances`. Only the fields the app shows. */
const listInstancesResponse = z.object({
  instances: z.array(
    z.object({
      id: z.string().min(1),
      name: z.string().nullish(),
      status: z.string(),
    }),
  ),
  total: z.number(),
})

/** Response of `POST /wa/instances/{instance_id}/webhooks`. */
const createWebhookResponse = z.object({ id: z.string().min(1) })

async function ignoreNotFound(operation: Promise<unknown>): Promise<void> {
  try {
    await operation
  } catch (error) {
    if (error instanceof ZapsterApiError && error.status === 404) return
    throw error
  }
}

/**
 * Instance and webhook endpoints of the Zapster API.
 * Reference: https://developer.zapsterapi.com (Instances, Webhooks).
 */
export class ZapsterInstanceGateway implements InstanceGateway {
  constructor(private readonly request: ZapsterHttpClient) {}

  async listInstances(token: string, page: number): Promise<InstancePage> {
    const response = await this.request<unknown>({
      method: 'GET',
      path: '/wa/instances',
      query: { page },
      token,
    })
    const parsed = listInstancesResponse.parse(response)

    return {
      instances: parsed.instances.map((instance) => ({
        id: instance.id,
        name: instance.name?.trim() || instance.id,
        status: instance.status,
      })),
      page,
      total: parsed.total,
    }
  }

  /**
   * Sending `url` (instead of `webhook_id`) creates a new webhook in the
   * account and associates it with the instance in one call.
   */
  async createWebhook(token: string, input: CreateWebhookInput): Promise<string> {
    const response = await this.request<unknown>({
      body: { events: input.events, name: input.name, url: input.url },
      method: 'POST',
      path: `/wa/instances/${encodeURIComponent(input.instanceId)}/webhooks`,
      token,
    })

    return createWebhookResponse.parse(response).id
  }

  /**
   * Two calls: the first removes the association with the instance, the
   * second removes the webhook from the account. Without the second one the
   * webhook would stay listed in the account with no instance attached.
   */
  async deleteWebhook(token: string, ref: WebhookRef): Promise<void> {
    const instanceId = encodeURIComponent(ref.instanceId)
    const webhookId = encodeURIComponent(ref.webhookId)

    await ignoreNotFound(
      this.request({
        method: 'DELETE',
        path: `/wa/instances/${instanceId}/webhooks/${webhookId}`,
        token,
      }),
    )
    await ignoreNotFound(
      this.request({ method: 'DELETE', path: `/webhooks/${webhookId}`, token }),
    )
  }
}
