import type { SessionRepository } from '../ports/session-repository'

export interface CleanupExpiredSessionsDeps {
  now: () => Date
  sessions: SessionRepository
}

/**
 * Deletes the data of demo sessions that expired without a sign out. The
 * webhook of such a session cannot be removed here, because the token only
 * ever lived in the visitor's cookie; its deliveries are answered with 404.
 */
export function cleanupExpiredSessions(deps: CleanupExpiredSessionsDeps): Promise<number> {
  return deps.sessions.deleteExpired(deps.now())
}
