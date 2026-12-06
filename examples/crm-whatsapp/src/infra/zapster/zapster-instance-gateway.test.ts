import { randomUUID } from 'node:crypto'

import { describe, expect, it, vi } from 'vitest'

import { ZapsterApiError, type ZapsterRequest } from './http-client'
import { ZapsterInstanceGateway } from './zapster-instance-gateway'

function makeSut() {
  const request = vi.fn<(input: ZapsterRequest) => Promise<unknown>>()
  const gateway = new ZapsterInstanceGateway(request as never)
  const token = `token-${randomUUID()}`

  return { gateway, request, token }
}

describe('ZapsterInstanceGateway', () => {
  it('lists a page of instances and falls back to the id when the name is empty', async () => {
    const { gateway, request, token } = makeSut()
    const named = { id: randomUUID(), name: 'Support line', status: 'connected' }
    const unnamed = { id: randomUUID(), name: '', status: 'offline' }
    request.mockResolvedValue({ instances: [named, unnamed], total: 2 })

    const page = await gateway.listInstances(token, 2)

    expect(request).toHaveBeenCalledWith({
      method: 'GET',
      path: '/wa/instances',
      query: { page: 2 },
      token,
    })
    expect(page).toEqual({
      instances: [named, { id: unnamed.id, name: unnamed.id, status: 'offline' }],
      page: 2,
      total: 2,
    })
  })

  it('creates a webhook by URL and returns its id', async () => {
    const { gateway, request, token } = makeSut()
    const webhookId = randomUUID()
    const input = {
      events: ['message.received'],
      instanceId: randomUUID(),
      name: 'demo',
      url: `https://crm.example.test/api/webhooks/zapster/${randomUUID()}`,
    }
    request.mockResolvedValue({ id: webhookId })

    expect(await gateway.createWebhook(token, input)).toBe(webhookId)
    expect(request).toHaveBeenCalledWith({
      body: { events: input.events, name: input.name, url: input.url },
      method: 'POST',
      path: `/wa/instances/${input.instanceId}/webhooks`,
      token,
    })
  })

  it('removes the association and then the webhook itself', async () => {
    const { gateway, request, token } = makeSut()
    const ref = { instanceId: randomUUID(), webhookId: randomUUID() }
    request.mockResolvedValue(undefined)

    await gateway.deleteWebhook(token, ref)

    expect(request.mock.calls.map(([call]) => `${call.method} ${call.path}`)).toEqual([
      `DELETE /wa/instances/${ref.instanceId}/webhooks/${ref.webhookId}`,
      `DELETE /webhooks/${ref.webhookId}`,
    ])
  })

  it('treats an already removed webhook as done', async () => {
    const { gateway, request, token } = makeSut()
    request.mockRejectedValue(new ZapsterApiError(404, undefined))

    await expect(
      gateway.deleteWebhook(token, { instanceId: randomUUID(), webhookId: randomUUID() }),
    ).resolves.toBeUndefined()
    expect(request).toHaveBeenCalledTimes(2)
  })

  it('reports any other failure', async () => {
    const { gateway, request, token } = makeSut()
    request.mockRejectedValue(new ZapsterApiError(401, 'unauthorized'))

    await expect(
      gateway.deleteWebhook(token, { instanceId: randomUUID(), webhookId: randomUUID() }),
    ).rejects.toMatchObject({ status: 401 })
  })
})
