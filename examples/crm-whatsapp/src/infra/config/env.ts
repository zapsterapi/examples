import 'server-only'

import { envSchema, type RawEnv } from './env-schema'
import type { Env } from './types'

/**
 * Reads, validates and maps the environment.
 *
 * The only module that reads `process.env`. Everything else receives typed
 * values from `getEnv()`, so a missing or malformed variable fails at startup,
 * in one place, with a readable message. The variables themselves are
 * documented in `env-schema.ts`; the resulting shape in `types.ts`.
 */

function removeTrailingSlashes(url: string): string {
  return url.replace(/\/+$/, '')
}

function toEnv(raw: RawEnv): Env {
  return {
    appUrl: removeTrailingSlashes(raw.APP_URL),
    databaseUrl: raw.DATABASE_URL,
    isProduction: raw.NODE_ENV === 'production',
    mode: raw.ZAPSTER_API_TOKEN && raw.ZAPSTER_INSTANCE_ID ? 'self-hosted' : 'demo',
    pgliteDataDir: raw.PGLITE_DATA_DIR,
    sessionSecret: raw.SESSION_SECRET,
    telemetry: {
      disabled: raw.ZAPSTER_TELEMETRY_DISABLED || raw.DO_NOT_TRACK,
      url: raw.ZAPSTER_TELEMETRY_URL,
    },
    webhookKey: raw.WEBHOOK_KEY,
    zapster: {
      apiUrl: removeTrailingSlashes(raw.ZAPSTER_API_URL),
      instanceId: raw.ZAPSTER_INSTANCE_ID,
      token: raw.ZAPSTER_API_TOKEN,
    },
  }
}

/**
 * Validates a set of variables and returns the app configuration.
 *
 * Throws one error that lists every invalid variable, so all problems show up
 * at once instead of one per restart.
 */
export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source)

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `- ${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('\n')

    throw new Error(
      `Invalid environment configuration:\n${details}\nSee .env.example for every variable and its purpose.`,
    )
  }

  return toEnv(result.data)
}

let cached: Env | undefined

/**
 * The app configuration, parsed on first use and cached for the process.
 *
 * Parsing is lazy so `next build` does not need runtime variables.
 */
export function getEnv(): Env {
  cached ??= parseEnv(process.env)
  return cached
}
