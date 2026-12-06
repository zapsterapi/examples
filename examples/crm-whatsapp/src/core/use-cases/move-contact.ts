import { isStage } from '../entities/contact'
import { DomainError } from '../errors'
import type { ContactRepository } from '../ports/contact-repository'

export interface MoveContactDeps {
  contacts: ContactRepository
}

export interface MoveContactInput {
  contactId: string
  sessionId: string
  stage: string
}

/** Moves a contact to another column of the board. */
export async function moveContact(deps: MoveContactDeps, input: MoveContactInput): Promise<void> {
  if (!isStage(input.stage)) {
    throw new DomainError('invalid_stage', 'Unknown stage.')
  }

  const updated = await deps.contacts.updateStage(input.sessionId, input.contactId, input.stage)

  if (!updated) {
    throw new DomainError('contact_not_found', 'Contact not found.')
  }
}
