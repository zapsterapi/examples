import 'server-only'

/**
 * Anonymous usage telemetry. This is the only telemetry code in the example.
 * The rules it follows are in the "Telemetry" section of the repository README:
 * https://github.com/zapsterapi/examples#telemetry
 *
 * What it does:
 *
 * 1. Client headers. Requests this example already makes to the Zapster API
 *    carry two extra headers (see `getClientHeaders`). No extra network call.
 *
 * 2. One "example started" event per process start (see `sendStartedEvent`).
 *    - Endpoint: the value of `ZAPSTER_TELEMETRY_URL`. There is no default
 *      endpoint yet, so when the variable is unset nothing is sent.
 *    - Payload: exactly the `StartedEvent` interface below, nothing else.
 *    - Install id: a random UUID stored in `.zapster/install-id`, inside the
 *      app folder. It is not linked to your Zapster account or API token.
 *    - Fire and forget, 2 second timeout, every failure is ignored.
 *
 * How to disable it: set `ZAPSTER_TELEMETRY_DISABLED=1` or `DO_NOT_TRACK=1`.
 * When disabled: no event, no install id file is created or read, no
 * `X-Zapster-Client` header, and `User-Agent` is the generic
 * `zapster-examples`.
 *
 * You can delete this file and its two call sites (`http-client.ts` and
 * `instrumentation.ts`). Nothing else depends on it.
 */
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

import packageJson from '../../../package.json'

const EXAMPLE_NAME = 'crm-whatsapp'
const EXAMPLE_VERSION = packageJson.version
const INSTALL_ID_FILE = path.join('.zapster', 'install-id')
const TIMEOUT_MS = 2000
const UUID_PATTERN = /^[0-9a-f-]{36}$/

export interface TelemetryConfig {
  disabled: boolean
  /** Endpoint of the "example started" event. Unset means no event. */
  url: string | undefined
}

interface StartedEvent {
  event: 'example_started'
  example: string
  install_id: string
  node_version: string
  platform: NodeJS.Platform
  version: string
}

/** Headers added to Zapster API requests. */
export function getClientHeaders(config: TelemetryConfig): Record<string, string> {
  if (config.disabled) {
    return { 'User-Agent': 'zapster-examples' }
  }

  return {
    'User-Agent': `zapster-examples/${EXAMPLE_NAME}/${EXAMPLE_VERSION}`,
    'X-Zapster-Client': `examples/${EXAMPLE_NAME}`,
  }
}

/** Reads the install id, creating it (and printing the notice) on first run. */
async function getInstallId(directory: string): Promise<string> {
  const file = path.join(directory, INSTALL_ID_FILE)

  try {
    const existing = (await readFile(file, 'utf8')).trim()
    if (UUID_PATTERN.test(existing)) return existing
  } catch {
    // First run: the file does not exist yet.
  }

  const installId = randomUUID()
  await mkdir(path.dirname(file), { recursive: true })
  await writeFile(file, `${installId}\n`, 'utf8')
  console.info(
    '[crm-whatsapp] Anonymous telemetry is on. Set ZAPSTER_TELEMETRY_DISABLED=1 to turn it off. Details: https://github.com/zapsterapi/examples#telemetry',
  )

  return installId
}

/**
 * Sends the "example started" event. Never throws and never blocks startup:
 * call it without `await`.
 */
export async function sendStartedEvent(
  config: TelemetryConfig,
  directory: string = process.cwd(),
): Promise<void> {
  if (config.disabled) return

  try {
    const installId = await getInstallId(directory)
    if (!config.url) return

    const payload: StartedEvent = {
      event: 'example_started',
      example: EXAMPLE_NAME,
      install_id: installId,
      node_version: process.version,
      platform: process.platform,
      version: EXAMPLE_VERSION,
    }

    await fetch(config.url, {
      body: JSON.stringify(payload),
      headers: { 'Content-Type': 'application/json' },
      method: 'POST',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch {
    // Telemetry must never affect the app.
  }
}
