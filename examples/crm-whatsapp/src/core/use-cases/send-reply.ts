import type { Credentials } from '../entities/credentials'
import { DomainError } from '../errors'
import type { ContactRepository } from '../ports/contact-repository'
import type { MessageRepository } from '../ports/message-repository'
import type { MessagingGateway } from '../ports/messaging-gateway'
import { recordMessage } from './record-message'

/** Limit of this app, chosen to keep replies conversational. */
export const MAX_REPLY_LENGTH = 4000

export interface SendReplyDeps {
  contacts: ContactRepository
  gateway: MessagingGateway
  messages: MessageRepository
  now: () => Date
  /**
   * When true, a reply is only allowed to contacts who wrote first. Demo mode
   * always runs with this on.
   */
  replyOnly: boolean
}

export interface SendReplyInput {
  contactId: string
  credentials: Credentials
  text: string
}

/** Sends a text reply to an existing contact and stores it in the conversation. */
export async function sendReply(deps: SendReplyDeps, input: SendReplyInput): Promise<void> {
  const text = input.text.trim()

  if (!text) {
    throw new DomainError('empty_message', 'Write a message before sending.')
  }

  if (text.length > MAX_REPLY_LENGTH) {
    throw new DomainError(
      'message_too_long',
      `Messages can have at most ${MAX_REPLY_LENGTH} characters.`,
    )
  }

  const { sessionId } = input.credentials
  const contact = await deps.contacts.findById(sessionId, input.contactId)

  if (!contact) {
    throw new DomainError('contact_not_found', 'Contact not found.')
  }

  if (deps.replyOnly && !contact.lastInboundAt) {
    throw new DomainError(
      'reply_only',
      'You can only reply to contacts who sent a message first.',
    )
  }

  const sent = await deps.gateway.sendText(input.credentials, {
    recipient: contact.phoneNumber ?? contact.id,
    text,
  })

  await recordMessage(deps, {
    contact: { id: contact.id, name: contact.name, phoneNumber: contact.phoneNumber },
    direction: 'outbound',
    id: sent.id,
    sentAt: deps.now(),
    sessionId,
    text,
    type: 'text',
  })
}
