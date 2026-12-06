import type { Contact } from '../entities/contact'
import { type Message, type MessageDirection, messagePreview } from '../entities/message'
import type { ContactRepository } from '../ports/contact-repository'
import type { MessageRepository } from '../ports/message-repository'

export interface RecordMessageDeps {
  contacts: ContactRepository
  messages: MessageRepository
}

export interface RecordMessageInput {
  contact: {
    id: string
    name: string | null
    phoneNumber: string | null
  }
  direction: MessageDirection
  id: string
  sentAt: Date
  sessionId: string
  text: string | null
  type: string
}

export type RecordMessageResult = 'recorded' | 'duplicate'

function later(a: Date | null, b: Date): Date {
  return a && a > b ? a : b
}

/**
 * Stores a message and keeps its contact up to date. Safe to call more than
 * once with the same message: the contact update is idempotent and the
 * message insert is guarded by a unique constraint.
 *
 * The contact is saved first on purpose. If the process dies between the two
 * writes, the redelivered webhook finds no message yet and completes the work.
 */
export async function recordMessage(
  deps: RecordMessageDeps,
  input: RecordMessageInput,
): Promise<RecordMessageResult> {
  const message: Message = {
    contactId: input.contact.id,
    direction: input.direction,
    id: input.id,
    sentAt: input.sentAt,
    sessionId: input.sessionId,
    text: input.text,
    type: input.type,
  }

  const existing = await deps.contacts.findById(input.sessionId, input.contact.id)
  const isNewest = !existing || input.sentAt >= existing.lastMessageAt
  const inboundAt = input.direction === 'inbound' ? input.sentAt : null

  const contact: Contact = {
    createdAt: existing?.createdAt ?? input.sentAt,
    id: input.contact.id,
    lastInboundAt: inboundAt
      ? later(existing?.lastInboundAt ?? null, inboundAt)
      : (existing?.lastInboundAt ?? null),
    lastMessageAt: isNewest ? input.sentAt : existing.lastMessageAt,
    lastMessagePreview: isNewest ? messagePreview(message) : existing.lastMessagePreview,
    name: input.contact.name ?? existing?.name ?? null,
    phoneNumber: input.contact.phoneNumber ?? existing?.phoneNumber ?? null,
    sessionId: input.sessionId,
    stage: existing?.stage ?? 'new',
  }

  await deps.contacts.save(contact)
  const inserted = await deps.messages.insertIfNew(message)

  return inserted ? 'recorded' : 'duplicate'
}
