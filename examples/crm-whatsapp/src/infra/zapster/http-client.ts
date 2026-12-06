import 'server-only'

/**
 * The only place that performs HTTP calls to the Zapster API.
 * Reference: https://developer.zapsterapi.com
 *
 * - Authentication: `Authorization: Bearer <token>`.
 * - Rate limit: the API answers `429` with a `Retry-After` header (seconds)
 *   when the token goes over its quota. The client waits and retries a few
 *   times before giving up.
 * - The token is never logged and never included in error messages.
 */

const MAX_RATE_LIMIT_RETRIES = 3
const DEFAULT_RETRY_AFTER_SECONDS = 1
const MAX_RETRY_AFTER_SECONDS = 10
const REQUEST_TIMEOUT_MS = 15_000

export interface ZapsterRequest {
  body?: unknown
  method: 'GET' | 'POST' | 'DELETE'
  /** Path under the base URL, such as `/wa/messages`. */
  path: string
  query?: Record<string, string | number | undefined>
  token: string
}

export interface ZapsterHttpClientOptions {
  apiUrl: string
  /** Extra headers on every request (client identification). */
  clientHeaders: Record<string, string>
  fetch?: typeof fetch
  sleep?: (milliseconds: number) => Promise<void>
}

export type ZapsterHttpClient = <TResponse>(request: ZapsterRequest) => Promise<TResponse>

/** A non-2xx answer from the API. `code` is the API error code when present. */
export class ZapsterApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string | undefined,
  ) {
    super(`Zapster API request failed with status ${status}${code ? ` (${code})` : ''}`)
    this.name = 'ZapsterApiError'
  }
}

const defaultSleep = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds))

function retryAfterMs(response: Response): number {
  const seconds = Number(response.headers.get('Retry-After'))
  const valid = Number.isFinite(seconds) && seconds > 0 ? seconds : DEFAULT_RETRY_AFTER_SECONDS

  return Math.min(valid, MAX_RETRY_AFTER_SECONDS) * 1000
}

/** Error bodies look like `{ "errors": [{ "code": "rate_limited", ... }] }`. */
async function readErrorCode(response: Response): Promise<string | undefined> {
  try {
    const body = (await response.json()) as { code?: unknown; errors?: Array<{ code?: unknown }> }
    const code = body.errors?.[0]?.code ?? body.code

    return typeof code === 'string' ? code : undefined
  } catch {
    return undefined
  }
}

function buildUrl(apiUrl: string, request: ZapsterRequest): string {
  const url = new URL(`${apiUrl}${request.path}`)

  for (const [key, value] of Object.entries(request.query ?? {})) {
    if (value !== undefined) url.searchParams.set(key, String(value))
  }

  return url.toString()
}

export function createZapsterHttpClient(options: ZapsterHttpClientOptions): ZapsterHttpClient {
  const doFetch = options.fetch ?? fetch
  const sleep = options.sleep ?? defaultSleep

  return async function request<TResponse>(input: ZapsterRequest): Promise<TResponse> {
    const url = buildUrl(options.apiUrl, input)
    const init: RequestInit = {
      body: input.body === undefined ? undefined : JSON.stringify(input.body),
      cache: 'no-store',
      headers: {
        ...options.clientHeaders,
        Accept: 'application/json',
        Authorization: `Bearer ${input.token}`,
        ...(input.body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      method: input.method,
    }

    for (let attempt = 0; ; attempt += 1) {
      const response = await doFetch(url, {
        ...init,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      })

      if (response.status === 429 && attempt < MAX_RATE_LIMIT_RETRIES) {
        await sleep(retryAfterMs(response))
        continue
      }

      if (!response.ok) {
        throw new ZapsterApiError(response.status, await readErrorCode(response))
      }

      if (response.status === 204) return undefined as TResponse

      return (await response.json()) as TResponse
    }
  }
}
