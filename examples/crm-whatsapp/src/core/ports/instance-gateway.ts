import type { InstancePage } from '../entities/instance'

export interface CreateWebhookInput {
  events: string[]
  instanceId: string
  name: string
  url: string
}

export interface WebhookRef {
  instanceId: string
  webhookId: string
}

/** Account-side operations of the Zapster API used by the demo setup. */
export interface InstanceGateway {
  /** Creates a new webhook and associates it with the instance. Returns its id. */
  createWebhook(token: string, input: CreateWebhookInput): Promise<string>
  /** Removes the association and the webhook itself. Missing pieces are not an error. */
  deleteWebhook(token: string, ref: WebhookRef): Promise<void>
  listInstances(token: string, page: number): Promise<InstancePage>
}
