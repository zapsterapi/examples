import { describe, expect, it } from 'vitest'

import { parseEnv } from './env'

const WEBHOOK_KEY = 'k'.repeat(32)

describe('parseEnv', () => {
  it('selects demo mode when no token is configured', () => {
    const env = parseEnv({})

    expect(env.mode).toBe('demo')
    expect(env.appUrl).toBe('http://localhost:3000')
    expect(env.zapster.apiUrl).toBe('https://api.zapsterapi.com/v1')
  })

  it('selects self-hosted mode when token, instance and webhook key are set', () => {
    const env = parseEnv({
      WEBHOOK_KEY,
      ZAPSTER_API_TOKEN: 'token',
      ZAPSTER_INSTANCE_ID: 'instance',
    })

    expect(env.mode).toBe('self-hosted')
  })

  it('rejects a token without an instance id', () => {
    expect(() => parseEnv({ ZAPSTER_API_TOKEN: 'token' })).toThrow(/ZAPSTER_INSTANCE_ID/)
  })

  it('rejects self-hosted mode without a webhook key', () => {
    expect(() =>
      parseEnv({ ZAPSTER_API_TOKEN: 'token', ZAPSTER_INSTANCE_ID: 'instance' }),
    ).toThrow(/WEBHOOK_KEY/)
  })

  it('rejects a short session secret', () => {
    expect(() => parseEnv({ SESSION_SECRET: 'short' })).toThrow(/SESSION_SECRET/)
  })

  it('disables telemetry with either opt-out variable', () => {
    expect(parseEnv({ ZAPSTER_TELEMETRY_DISABLED: '1' }).telemetry.disabled).toBe(true)
    expect(parseEnv({ DO_NOT_TRACK: '1' }).telemetry.disabled).toBe(true)
    expect(parseEnv({}).telemetry.disabled).toBe(false)
  })

  it('passes a telemetry endpoint override through and treats a blank one as unset', () => {
    const override = 'https://collector.example.com/v1/events/examples'

    expect(parseEnv({ ZAPSTER_TELEMETRY_URL: override }).telemetry.url).toBe(override)
    expect(parseEnv({ ZAPSTER_TELEMETRY_URL: '  ' }).telemetry.url).toBeUndefined()
    expect(parseEnv({}).telemetry.url).toBeUndefined()
  })

  it('removes trailing slashes from URLs', () => {
    const env = parseEnv({ APP_URL: 'https://crm.example.com/' })

    expect(env.appUrl).toBe('https://crm.example.com')
  })

  it('keeps telemetry on when a flag is set to "false" or "0"', () => {
    expect(parseEnv({ ZAPSTER_TELEMETRY_DISABLED: 'false' }).telemetry.disabled).toBe(false)
    expect(parseEnv({ DO_NOT_TRACK: '0' }).telemetry.disabled).toBe(false)
  })

  it('treats an empty variable as not set', () => {
    const env = parseEnv({ DATABASE_URL: '', ZAPSTER_API_TOKEN: '  ', ZAPSTER_INSTANCE_ID: '' })

    expect(env.databaseUrl).toBeUndefined()
    expect(env.mode).toBe('demo')
  })

  it('lists every invalid variable and points to .env.example', () => {
    expect(() => parseEnv({ APP_URL: 'not-a-url', SESSION_SECRET: 'short' })).toThrow(
      /APP_URL[\s\S]*SESSION_SECRET[\s\S]*\.env\.example/,
    )
  })
})
