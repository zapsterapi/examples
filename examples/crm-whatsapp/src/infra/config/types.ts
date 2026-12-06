/**
 * The configuration contract the rest of the app depends on.
 *
 * These types describe configuration after it was read and validated. They do
 * not know about `process.env`, variable names or zod: that lives in
 * `env-schema.ts` (raw variables) and `env.ts` (parsing and mapping).
 */

/**
 * How the app gets its Zapster credentials.
 *
 * - `self-hosted`: one account and one instance, configured with environment
 *   variables. Meant for running the CRM for yourself.
 * - `demo`: no credentials in the environment. Each visitor pastes a token on
 *   `/setup` and picks an instance. Meant for a public live demo.
 */
export type AppMode = 'self-hosted' | 'demo'

/** Telemetry settings. See the "Telemetry" section of the repository README. */
export interface TelemetryConfig {
  /**
   * True when telemetry is off, either through `ZAPSTER_TELEMETRY_DISABLED`
   * or the cross-tool `DO_NOT_TRACK`.
   */
  disabled: boolean
  /**
   * Override of the "example started" endpoint. Undefined means the default
   * collector defined in the telemetry module.
   */
  url: string | undefined
}

/** Zapster API settings. */
export interface ZapsterConfig {
  /** Base URL of the Zapster API, without a trailing slash. */
  apiUrl: string
  /** Instance used in self-hosted mode. Undefined in demo mode. */
  instanceId: string | undefined
  /** API token used in self-hosted mode. Undefined in demo mode. Server only. */
  token: string | undefined
}

/** Validated configuration of the app. Read it with `getEnv()`. */
export interface Env {
  /** Public URL of the app, without a trailing slash. Webhooks are delivered to it. */
  appUrl: string
  /** Postgres connection string. Undefined means the local PGlite database is used. */
  databaseUrl: string | undefined
  /** True when `NODE_ENV` is `production`. */
  isProduction: boolean
  /** Credential mode, derived from which variables are set. */
  mode: AppMode
  /** Folder where PGlite stores its data when `databaseUrl` is undefined. */
  pgliteDataDir: string
  /** Secret that encrypts the demo session cookie. Undefined outside demo mode or in development. */
  sessionSecret: string | undefined
  telemetry: TelemetryConfig
  /** Secret part of the self-hosted webhook URL. Undefined in demo mode. */
  webhookKey: string | undefined
  zapster: ZapsterConfig
}
