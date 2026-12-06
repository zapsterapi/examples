import 'server-only'

import { z } from 'zod'

/**
 * The only module that reads `process.env`. Everything else receives values
 * from `getEnv()`, so a missing or malformed variable fails in one place with
 * a readable message.
 */

const optionalString = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? value : undefined))

const flag = z
  .string()
  .optional()
  .transform((value) => value === '1' || value === 'true')

const schema = z
  .object({
    APP_URL: z.url().default('http://localhost:3000'),
    DATABASE_URL: optionalString,
    DO_NOT_TRACK: flag,
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PGLITE_DATA_DIR: z.string().trim().min(1).default('.zapster/pglite'),
    SESSION_SECRET: optionalString,
    WEBHOOK_KEY: optionalString,
    ZAPSTER_API_TOKEN: optionalString,
    ZAPSTER_API_URL: z.url().default('https://api.zapsterapi.com/v1'),
    ZAPSTER_INSTANCE_ID: optionalString,
    ZAPSTER_TELEMETRY_DISABLED: flag,
    ZAPSTER_TELEMETRY_URL: optionalString,
  })
  .superRefine((env, ctx) => {
    const hasToken = Boolean(env.ZAPSTER_API_TOKEN)
    const hasInstance = Boolean(env.ZAPSTER_INSTANCE_ID)

    if (hasToken !== hasInstance) {
      ctx.addIssue({
        code: 'custom',
        message:
          'ZAPSTER_API_TOKEN and ZAPSTER_INSTANCE_ID must be set together (self-hosted mode) or both left empty (demo mode).',
        path: [hasToken ? 'ZAPSTER_INSTANCE_ID' : 'ZAPSTER_API_TOKEN'],
      })
    }

    if (hasToken && hasInstance && (env.WEBHOOK_KEY?.length ?? 0) < MIN_SECRET_LENGTH) {
      ctx.addIssue({
        code: 'custom',
        message: `WEBHOOK_KEY is required in self-hosted mode and must have at least ${MIN_SECRET_LENGTH} characters.`,
        path: ['WEBHOOK_KEY'],
      })
    }

    if (env.SESSION_SECRET && env.SESSION_SECRET.length < MIN_SECRET_LENGTH) {
      ctx.addIssue({
        code: 'custom',
        message: `SESSION_SECRET must have at least ${MIN_SECRET_LENGTH} characters.`,
        path: ['SESSION_SECRET'],
      })
    }
  })

export const MIN_SECRET_LENGTH = 32

export type AppMode = 'self-hosted' | 'demo'

export interface Env {
  appUrl: string
  databaseUrl: string | undefined
  isProduction: boolean
  mode: AppMode
  pgliteDataDir: string
  sessionSecret: string | undefined
  telemetry: { disabled: boolean; url: string | undefined }
  webhookKey: string | undefined
  zapster: {
    apiUrl: string
    instanceId: string | undefined
    token: string | undefined
  }
}

export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = schema.safeParse(source)

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `- ${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('\n')
    throw new Error(`Invalid environment configuration:\n${details}`)
  }

  const env = result.data

  return {
    appUrl: env.APP_URL.replace(/\/+$/, ''),
    databaseUrl: env.DATABASE_URL,
    isProduction: env.NODE_ENV === 'production',
    mode: env.ZAPSTER_API_TOKEN && env.ZAPSTER_INSTANCE_ID ? 'self-hosted' : 'demo',
    pgliteDataDir: env.PGLITE_DATA_DIR,
    sessionSecret: env.SESSION_SECRET,
    telemetry: {
      disabled: env.ZAPSTER_TELEMETRY_DISABLED || env.DO_NOT_TRACK,
      url: env.ZAPSTER_TELEMETRY_URL,
    },
    webhookKey: env.WEBHOOK_KEY,
    zapster: {
      apiUrl: env.ZAPSTER_API_URL.replace(/\/+$/, ''),
      instanceId: env.ZAPSTER_INSTANCE_ID,
      token: env.ZAPSTER_API_TOKEN,
    },
  }
}

let cached: Env | undefined

/** Parsed lazily so `next build` does not need runtime variables. */
export function getEnv(): Env {
  cached ??= parseEnv(process.env)
  return cached
}
