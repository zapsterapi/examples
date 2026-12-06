import type { Contact, Stage } from '../entities/contact'

export interface ContactRepository {
  findById(sessionId: string, id: string): Promise<Contact | null>
  listBySession(sessionId: string): Promise<Contact[]>
  /**
   * Inserts the contact, or updates the stored one with the same id. The stage
   * of a stored contact is kept: only `updateStage` changes it.
   */
  save(contact: Contact): Promise<void>
  /** Returns false when the contact does not exist. */
  updateStage(sessionId: string, id: string, stage: Stage): Promise<boolean>
}
