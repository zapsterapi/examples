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
 *    - Endpoint: `POST https://telemetry.zapsterapi.com/v1/events/examples`
 *      (`DEFAULT_TELEMETRY_URL`), with `Content-Type: application/json`.
 *      `ZAPSTER_TELEMETRY_URL` overrides it, for testing or to run your own
 *      collector. An empty value counts as unset and keeps the default; to
 *      send nothing, disable telemetry instead.
 *    - Payload: exactly this JSON object, nothing else (`StartedEvent` below):
 *
 *        {
 *          "event": "example_started",
 *          "example": "crm-whatsapp",
 *          "install_id": "<random UUID v4>",
 *          "node_version": "<process.version, e.g. v22.11.0>",
 *          "platform": "<process.platform, e.g. linux, darwin or win32>",
 *          "version": "<version of this example, from package.json>"
 *        }
 *
 *    - Install id: a random UUID stored in `.zapster/install-id`, inside the
 *      app folder. It is not linked to your Zapster account or API token.
 *    - The collector uses the IP address of the request only for rate
 *      limiting. It does not store it or pass it on.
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

/** Collector of the "example started" event. Overridden by `ZAPSTER_TELEMETRY_URL`. */
export const DEFAULT_TELEMETRY_URL = 'https://telemetry.zapsterapi.com/v1/events/examples'

const EXAMPLE_NAME = 'crm-whatsapp'
const EXAMPLE_VERSION = packageJson.version
const INSTALL_ID_FILE = path.join('.zapster', 'install-id')
const TIMEOUT_MS = 2000
/** UUID v4, what `randomUUID()` produces and the collector accepts. */
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

export interface TelemetryConfig {
  disabled: boolean
  /** Endpoint override. Undefined or empty means `DEFAULT_TELEMETRY_URL`. */
  url: string | undefined
}

interface StartedEvent {
  event: 'example_started'
  example: typeof EXAMPLE_NAME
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

    const payload: StartedEvent = {
      event: 'example_started',
      example: EXAMPLE_NAME,
      install_id: installId,
      node_version: process.version,
      platform: process.platform,
      version: EXAMPLE_VERSION,
    }

    await fetch(config.url || DEFAULT_TELEMETRY_URL, {
      body: JSON.stringify(payload),
      headers: { 'Content-Type': 'application/json' },
      method: 'POST',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch {
    // Telemetry must never affect the app.
  }
}
