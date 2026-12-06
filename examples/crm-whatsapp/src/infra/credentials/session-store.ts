import 'server-only'

import { cookies } from 'next/headers'

import {
  sealSession,
  type Session,
  SESSION_COOKIE_NAME,
  unsealSession,
} from './session-cookie'

export interface SessionStoreConfig {
  secret: string
  /** Send the cookie only over HTTPS. */
  secure: boolean
}

/** Reads and writes the session cookie of the current request. */
export class SessionStore {
  constructor(private readonly config: SessionStoreConfig) {}

  async read(): Promise<Session | null> {
    const store = await cookies()

    return unsealSession(store.get(SESSION_COOKIE_NAME)?.value, this.config.secret)
  }

  /** Only callable from a server action or a route handler. */
  async write(session: Session, expiresAt: Date): Promise<void> {
    const store = await cookies()

    store.set(SESSION_COOKIE_NAME, await sealSession(session, this.config.secret, expiresAt), {
      expires: expiresAt,
      httpOnly: true,
      path: '/',
      sameSite: 'lax',
      secure: this.config.secure,
    })
  }

  /** Only callable from a server action or a route handler. */
  async clear(): Promise<void> {
    const store = await cookies()

    store.delete(SESSION_COOKIE_NAME)
  }
}
