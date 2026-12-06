import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { DEFAULT_TELEMETRY_URL, getClientHeaders, sendStartedEvent } from './telemetry'

const ENDPOINT = 'https://telemetry.example.com/events'

/** Formats the collector accepts, field by field (it refuses anything else). */
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const NODE_VERSION = /^v\d{1,3}\.\d{1,3}\.\d{1,3}$/
const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(-[0-9A-Za-z.-]+)?(\+[0-9A-Za-z.-]+)?$/
const PLATFORMS = [
  'aix',
  'android',
  'cygwin',
  'darwin',
  'freebsd',
  'haiku',
  'linux',
  'netbsd',
  'openbsd',
  'sunos',
  'win32',
]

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

  it('sends nothing even without an override when disabled', async () => {
    await sendStartedEvent({ disabled: true, url: undefined }, directory)

    expect(fetchMock).not.toHaveBeenCalled()
    expect(existsSync(installIdFile())).toBe(false)
  })

  it('sends to the default collector when no override is set', async () => {
    await sendStartedEvent({ disabled: false, url: undefined }, directory)

    expect(DEFAULT_TELEMETRY_URL).toBe('https://telemetry.zapsterapi.com/v1/events/examples')
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0]?.[0]).toBe(DEFAULT_TELEMETRY_URL)
  })

  it('treats an empty override as unset', async () => {
    await sendStartedEvent({ disabled: false, url: '' }, directory)

    expect(fetchMock.mock.calls[0]?.[0]).toBe(DEFAULT_TELEMETRY_URL)
  })

  it('sends to the override when one is set', async () => {
    await sendStartedEvent({ disabled: false, url: ENDPOINT }, directory)

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0]?.[0]).toBe(ENDPOINT)
  })

  it('posts JSON in the exact shape the collector accepts', async () => {
    await sendStartedEvent({ disabled: false, url: ENDPOINT }, directory)

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    const body = init.body as string
    const payload = JSON.parse(body) as Record<string, unknown>
    const installId = (await readFile(installIdFile(), 'utf8')).trim()

    expect(init.method).toBe('POST')
    expect(init.headers).toEqual({ 'Content-Type': 'application/json' })
    expect(Buffer.byteLength(body)).toBeLessThanOrEqual(1024)
    expect(Object.keys(payload).sort()).toEqual([
      'event',
      'example',
      'install_id',
      'node_version',
      'platform',
      'version',
    ])
    expect(payload.event).toBe('example_started')
    expect(payload.example).toBe('crm-whatsapp')
    expect(payload.install_id).toBe(installId)
    expect(payload.install_id).toMatch(UUID_V4)
    expect(payload.node_version).toBe(process.version)
    expect(payload.node_version).toMatch(NODE_VERSION)
    expect(PLATFORMS).toContain(payload.platform)
    expect(payload.version).toMatch(SEMVER)
    expect((payload.version as string).length).toBeLessThanOrEqual(64)
  })

  it('replaces a stored install id that is not a UUID v4', async () => {
    await mkdir(path.dirname(installIdFile()), { recursive: true })
    await writeFile(installIdFile(), '00000000-0000-0000-0000-000000000000\n', 'utf8')

    await sendStartedEvent({ disabled: false, url: ENDPOINT }, directory)

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    const payload = JSON.parse(init.body as string) as Record<string, unknown>
    expect(payload.install_id).toMatch(UUID_V4)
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
