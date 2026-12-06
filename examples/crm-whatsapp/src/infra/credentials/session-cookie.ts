import 'server-only'

import { createHash } from 'node:crypto'

import { EncryptJWT, jwtDecrypt } from 'jose'
import { z } from 'zod'

/**
 * The demo session lives in one encrypted cookie (JWE, AES-256-GCM). It is
 * the only place the visitor's API token is kept: not the database, not
 * `localStorage`, not a log. The browser cannot read it (`httpOnly`), and
 * without `SESSION_SECRET` nobody can decrypt it.
 */

export const SESSION_COOKIE_NAME = 'crm_session'

/** A visitor who pasted a token and has not chosen an instance yet. */
const pendingSession = z.object({
  kind: z.literal('pending'),
  token: z.string().min(1),
})

/** A visitor connected to an instance. */
const activeSession = z.object({
  instanceId: z.string().min(1),
  instanceName: z.string(),
  kind: z.literal('active'),
  sessionId: z.string().min(1),
  token: z.string().min(1),
  /** The webhook this session created, removed on sign out. */
  webhookId: z.string().min(1),
})

const sessionSchema = z.discriminatedUnion('kind', [pendingSession, activeSession])

export type PendingSession = z.infer<typeof pendingSession>
export type ActiveSession = z.infer<typeof activeSession>
export type Session = PendingSession | ActiveSession

/** Time to choose an instance after pasting the token. */
export const PENDING_SESSION_TTL_SECONDS = 15 * 60

function encryptionKey(secret: string): Uint8Array {
  return createHash('sha256').update(secret).digest()
}

export async function sealSession(
  session: Session,
  secret: string,
  expiresAt: Date,
): Promise<string> {
  return new EncryptJWT({ session })
    .setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .encrypt(encryptionKey(secret))
}

/** Null for a missing, tampered, expired or malformed cookie. */
export async function unsealSession(
  value: string | undefined,
  secret: string,
): Promise<Session | null> {
  if (!value) return null

  try {
    const { payload } = await jwtDecrypt(value, encryptionKey(secret))
    const parsed = sessionSchema.safeParse(payload.session)

    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}
