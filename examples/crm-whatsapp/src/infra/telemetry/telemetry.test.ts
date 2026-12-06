import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getClientHeaders, sendStartedEvent } from './telemetry'

const ENDPOINT = 'https://telemetry.example.com/events'

describe('telemetry', () => {
  let directory: string
  const fetchMock = vi.fn()

  beforeEach(async () => {
    directory = await mkdtemp(path.join(tmpdir(), 'crm-telemetry-'))
    fetchMock.mockReset().mockResolvedValue(new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', fetchMock)
    vi.spyOn(console, 'info').mockImplementation(() => undefined)
  })

  afterEach(async () => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    await rm(directory, { force: true, recursive: true })
  })

  const installIdFile = () => path.join(directory, '.zapster', 'install-id')

  it('identifies the example in the client headers', () => {
    const headers = getClientHeaders({ disabled: false, url: undefined })

    expect(headers['User-Agent']).toMatch(/^zapster-examples\/crm-whatsapp\/\d+\.\d+\.\d+$/)
    expect(headers['X-Zapster-Client']).toBe('examples/crm-whatsapp')
  })

  it('reduces the headers to a generic user agent when disabled', () => {
    expect(getClientHeaders({ disabled: true, url: ENDPOINT })).toEqual({
      'User-Agent': 'zapster-examples',
    })
  })

  it('sends nothing and creates no install id when disabled', async () => {
    await sendStartedEvent({ disabled: true, url: ENDPOINT }, directory)

    expect(fetchMock).not.toHaveBeenCalled()
    expect(existsSync(installIdFile())).toBe(false)
  })

  it('sends nothing when no endpoint is configured', async () => {
    await sendStartedEvent({ disabled: false, url: undefined }, directory)

    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('sends only the documented fields', async () => {
    await sendStartedEvent({ disabled: false, url: ENDPOINT }, directory)

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    const payload = JSON.parse(init.body as string) as Record<string, unknown>
    const installId = (await readFile(installIdFile(), 'utf8')).trim()

    expect(url).toBe(ENDPOINT)
    expect(Object.keys(payload).sort()).toEqual([
      'event',
      'example',
      'install_id',
      'node_version',
      'platform',
      'version',
    ])
    expect(payload.install_id).toBe(installId)
    expect(payload.example).toBe('crm-whatsapp')
  })

  it('reuses the install id and prints the notice only once', async () => {
    await sendStartedEvent({ disabled: false, url: ENDPOINT }, directory)
    const first = await readFile(installIdFile(), 'utf8')
    await sendStartedEvent({ disabled: false, url: ENDPOINT }, directory)

    expect(await readFile(installIdFile(), 'utf8')).toBe(first)
    expect(console.info).toHaveBeenCalledTimes(1)
  })

  it('ignores a failing endpoint', async () => {
    fetchMock.mockRejectedValue(new Error('network down'))

    await expect(
      sendStartedEvent({ disabled: false, url: ENDPOINT }, directory),
    ).resolves.toBeUndefined()
  })
})
