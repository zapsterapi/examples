/** Runs once when the Next.js server process starts. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return

  const { getEnv } = await import('@/infra/config/env')
  const { sendStartedEvent } = await import('@/infra/telemetry/telemetry')

  // Fire and forget: telemetry never blocks or breaks startup.
  void sendStartedEvent(getEnv().telemetry)
}
