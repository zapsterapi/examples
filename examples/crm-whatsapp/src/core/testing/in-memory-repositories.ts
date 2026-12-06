import type { Contact, Stage } from '../entities/contact'
import type { Message } from '../entities/message'
import type { ContactRepository } from '../ports/contact-repository'
import type { MessageRepository } from '../ports/message-repository'

const key = (sessionId: string, id: string) => `${sessionId}:${id}`

export class InMemoryContactRepository implements ContactRepository {
  readonly items = new Map<string, Contact>()

  async findById(sessionId: string, id: string) {
    return this.items.get(key(sessionId, id)) ?? null
  }

  async listBySession(sessionId: string) {
    return [...this.items.values()]
      .filter((contact) => contact.sessionId === sessionId)
      .sort((a, b) => b.lastMessageAt.getTime() - a.lastMessageAt.getTime())
  }

  async save(contact: Contact) {
    this.items.set(key(contact.sessionId, contact.id), { ...contact })
  }

  async updateStage(sessionId: string, id: string, stage: Stage) {
    const contact = this.items.get(key(sessionId, id))
    if (!contact) return false

    contact.stage = stage
    return true
  }
}

export class InMemoryMessageRepository implements MessageRepository {
  readonly items = new Map<string, Message>()

  async insertIfNew(message: Message) {
    const id = key(message.sessionId, message.id)
    if (this.items.has(id)) return false

    this.items.set(id, { ...message })
    return true
  }

  async listByContact(sessionId: string, contactId: string) {
    return [...this.items.values()]
      .filter((message) => message.sessionId === sessionId && message.contactId === contactId)
      .sort((a, b) => a.sentAt.getTime() - b.sentAt.getTime())
  }
}
