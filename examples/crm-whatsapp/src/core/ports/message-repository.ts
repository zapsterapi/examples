import type { Message } from '../entities/message'

export interface MessageRepository {
  /**
   * Stores the message unless one with the same id already exists for the
   * session. Returns true when it was inserted. This is what makes webhook
   * processing idempotent, so it must be backed by a unique constraint.
   */
  insertIfNew(message: Message): Promise<boolean>
  /** Oldest first. */
  listByContact(sessionId: string, contactId: string): Promise<Message[]>
}
