import 'server-only'

import { z } from 'zod'

/**
 * Every environment variable the app reads, with its validation rules.
 *
 * `.env.example` documents the same variables for people. Keep both files in
 * the same order and sections, so a change in one is easy to mirror in the
 * other.
 */

/**
 * Minimum length of the secrets `WEBHOOK_KEY` and `SESSION_SECRET`.
 *
 * Long enough that guessing the value is not practical. The suggested command,
 * `openssl rand -hex 32`, produces 64 characters.
 */
export const MIN_SECRET_LENGTH = 32

/**
 * Optional text value. Surrounding spaces are removed and an empty string
 * becomes `undefined`, so a blank line such as `WEBHOOK_KEY=` in `.env` means
 * "not set" instead of "set to an empty value".
 */
const optionalString = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? value : undefined))

/**
 * Strict on/off switch. Only `1` or `true` turn it on; anything else, including
 * `0`, `false` or no value, is off.
 *
 * `z.coerce.boolean()` is avoided on purpose: it converts any non-empty string
 * to `true`, so `FLAG=false` would turn the flag on.
 */
const flag = z
  .string()
  .optional()
  .transform((value) => value === '1' || value === 'true')

export const envSchema = z
  .object({
    // --- Mode ---------------------------------------------------------------

    /**
     * Zapster API token for self-hosted mode.
     *
     * The Bearer token of your Zapster account, created at
     * https://app.zapsterapi.com/tokens. The CRM sends it on every request to
     * the Zapster API. It stays on the server and is never sent to the browser.
     *
     * - Type: string
     * - Default: none
     * - Required: in self-hosted mode, together with `ZAPSTER_INSTANCE_ID`.
     *   Leave it empty to run in demo mode.
     */
    ZAPSTER_API_TOKEN: optionalString,

    /**
     * Instance the CRM works with in self-hosted mode.
     *
     * The id of the connected WhatsApp number in your Zapster account. Incoming
     * messages of this instance fill the board, and replies are sent from it.
     *
     * - Type: string
     * - Default: none
     * - Required: in self-hosted mode, together with `ZAPSTER_API_TOKEN`.
     */
    ZAPSTER_INSTANCE_ID: optionalString,

    /**
     * Secret part of the webhook URL in self-hosted mode.
     *
     * The Zapster API delivers events to
     * `<APP_URL>/api/webhooks/zapster/<WEBHOOK_KEY>`. Requests with any other
     * key are rejected, so only whoever knows the URL can post events. Generate
     * it with `openssl rand -hex 32` and register the full URL as described in
     * the README.
     *
     * - Type: string, at least `MIN_SECRET_LENGTH` (32) characters
     * - Default: none
     * - Required: in self-hosted mode. Not used in demo mode, which creates one
     *   key per session.
     */
    WEBHOOK_KEY: optionalString,

    // --- App ----------------------------------------------------------------

    /**
     * Public URL of the app.
     *
     * Used to build webhook URLs, so the Zapster API must be able to reach it.
     * In local development, set it to the HTTPS address of your tunnel
     * (cloudflared or ngrok). A trailing slash is removed.
     *
     * - Type: URL
     * - Default: `http://localhost:3000`
     * - Required: no, but webhooks only arrive when it is publicly reachable.
     */
    APP_URL: z.url().default('http://localhost:3000'),

    /**
     * Secret that encrypts the demo session cookie.
     *
     * The cookie holds the visitor's token, encrypted with this value. Changing
     * it signs every visitor out.
     *
     * - Type: string, at least `MIN_SECRET_LENGTH` (32) characters
     * - Default: none. In development, a fixed insecure value is used with a
     *   warning.
     * - Required: in demo mode when `NODE_ENV` is `production`.
     */
    SESSION_SECRET: optionalString,

    /**
     * Runtime environment, set by Next.js and most hosting providers.
     *
     * In `production` the app requires `SESSION_SECRET` in demo mode and marks
     * the session cookie as `secure`.
     *
     * - Type: `development` | `production` | `test`
     * - Default: `development`
     * - Required: no. You rarely set it yourself.
     */
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),

    // --- Database -----------------------------------------------------------

    /**
     * Postgres connection string.
     *
     * When set, the app uses this Postgres server. When empty, it uses PGlite,
     * a Postgres stored in a local folder. Use a real server to run more than
     * one app process or replica, since PGlite only serves one process.
     *
     * - Type: connection string, for example
     *   `postgres://user:password@localhost:5432/crm`
     * - Default: none (PGlite)
     * - Required: no. Recommended in production.
     */
    DATABASE_URL: optionalString,

    /**
     * Folder where PGlite stores its data.
     *
     * Only used when `DATABASE_URL` is empty. Deleting the folder resets the
     * local database.
     *
     * - Type: path, relative to the app folder or absolute
     * - Default: `.zapster/pglite`
     * - Required: no
     */
    PGLITE_DATA_DIR: z.string().trim().min(1).default('.zapster/pglite'),

    // --- Zapster API --------------------------------------------------------

    /**
     * Base URL of the Zapster API.
     *
     * Only change it if Zapster support asks you to. A trailing slash is
     * removed.
     *
     * - Type: URL
     * - Default: `https://api.zapsterapi.com/v1`
     * - Required: no
     */
    ZAPSTER_API_URL: z.url().default('https://api.zapsterapi.com/v1'),

    // --- Telemetry ----------------------------------------------------------

    /**
     * Turns off anonymous usage telemetry.
     *
     * When on, no "example started" event is sent and API requests carry only a
     * generic `User-Agent`. See the "Telemetry" section of the repository
     * README for what is collected.
     *
     * - Type: flag, `1` or `true` to turn telemetry off
     * - Default: off (telemetry enabled)
     * - Required: no
     */
    ZAPSTER_TELEMETRY_DISABLED: flag,

    /**
     * Cross-tool standard to opt out of telemetry. Same effect as
     * `ZAPSTER_TELEMETRY_DISABLED`.
     *
     * - Type: flag, `1` or `true` to turn telemetry off
     * - Default: off
     * - Required: no
     */
    DO_NOT_TRACK: flag,

    /**
     * Endpoint of the anonymous "example started" event.
     *
     * Overrides the default collector, to test the event or to send it to a
     * collector you run yourself. An empty value counts as unset and keeps the
     * default. To send nothing, use `ZAPSTER_TELEMETRY_DISABLED` instead.
     *
     * - Type: URL
     * - Default: `https://telemetry.zapsterapi.com/v1/events/examples`
     * - Required: no
     */
    ZAPSTER_TELEMETRY_URL: optionalString,
  })
  .superRefine((env, ctx) => {
    const hasToken = Boolean(env.ZAPSTER_API_TOKEN)
    const hasInstance = Boolean(env.ZAPSTER_INSTANCE_ID)

    // Self-hosted mode needs both values; demo mode needs neither.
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

/** Raw variables after validation, before they are mapped to `Env`. */
export type RawEnv = z.infer<typeof envSchema>
