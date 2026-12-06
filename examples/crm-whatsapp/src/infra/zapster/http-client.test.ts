import { randomUUID } from 'node:crypto'

import { describe, expect, it, vi } from 'vitest'

import { createZapsterHttpClient, ZapsterApiError } from './http-client'

const API_URL = 'https://api.example.test/v1'

function json(body: unknown, init: ResponseInit = {}) {
  return new Response(JSON.stringify(body), {
    headers: { 'Content-Type': 'application/json', ...init.headers },
    status: init.status ?? 200,
  })
}

function rateLimited(retryAfter = '2') {
  return json(
    { errors: [{ code: 'rate_limited' }] },
    { headers: { 'Retry-After': retryAfter }, status: 429 },
  )
}

function makeSut() {
  const fetchMock = vi.fn<typeof fetch>()
  const sleep = vi.fn<(milliseconds: number) => Promise<void>>().mockResolvedValue()
  const token = `token-${randomUUID()}`
  const request = createZapsterHttpClient({
    apiUrl: API_URL,
    clientHeaders: { 'User-Agent': 'zapster-examples/crm-whatsapp/0.0.0' },
    fetch: fetchMock,
    sleep,
  })

  return { fetchMock, request, sleep, token }
}

describe('createZapsterHttpClient', () => {
  it('sends the bearer token, the client headers and the JSON body', async () => {
    const { fetchMock, request, token } = makeSut()
    const body = { text: `hello ${randomUUID()}` }
    fetchMock.mockResolvedValue(json({ ok: true }))

    await request({ body, method: 'POST', path: '/wa/messages', token })

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe(`${API_URL}/wa/messages`)
    expect(init.method).toBe('POST')
    expect(init.body).toBe(JSON.stringify(body))
    expect(init.headers).toMatchObject({
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'zapster-examples/crm-whatsapp/0.0.0',
    })
  })

  it('adds defined query parameters to the URL', async () => {
    const { fetchMock, request, token } = makeSut()
    fetchMock.mockResolvedValue(json({}))

    await request({
      method: 'GET',
      path: '/wa/instances',
      query: { page: 2, status: undefined },
      token,
    })

    expect(fetchMock.mock.calls[0]?.[0]).toBe(`${API_URL}/wa/instances?page=2`)
  })

  it('waits for Retry-After and retries when rate limited', async () => {
    const { fetchMock, request, sleep, token } = makeSut()
    fetchMock.mockResolvedValueOnce(rateLimited('2')).mockResolvedValueOnce(json({ ok: true }))

    const result = await request({ method: 'GET', path: '/wa/instances', token })

    expect(result).toEqual({ ok: true })
    expect(sleep).toHaveBeenCalledWith(2000)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('gives up after the retry budget is spent', async () => {
    const { fetchMock, request, token } = makeSut()
    fetchMock.mockImplementation(async () => rateLimited())

    await expect(request({ method: 'GET', path: '/wa/instances', token })).rejects.toMatchObject({
      code: 'rate_limited',
      status: 429,
    })
    expect(fetchMock).toHaveBeenCalledTimes(4)
  })

  it('throws an error with the API code and without the token', async () => {
    const { fetchMock, request, token } = makeSut()
    fetchMock.mockResolvedValue(json({ errors: [{ code: 'unauthorized' }] }, { status: 401 }))

    const error = await request({ method: 'GET', path: '/wa/instances', token }).catch(
      (caught: unknown) => caught,
    )

    expect(error).toBeInstanceOf(ZapsterApiError)
    expect(error).toMatchObject({ code: 'unauthorized', status: 401 })
    expect((error as Error).message).not.toContain(token)
  })

  it('returns undefined for an empty 204 answer', async () => {
    const { fetchMock, request, token } = makeSut()
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))

    expect(
      await request({ method: 'DELETE', path: '/wa/instances/a/webhooks/b', token }),
    ).toBeUndefined()
  })
})
