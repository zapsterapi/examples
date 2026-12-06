export const STAGES = ['new', 'negotiating', 'closed'] as const

export type Stage = (typeof STAGES)[number]

export const STAGE_LABELS: Record<Stage, string> = {
  closed: 'Closed',
  negotiating: 'Negotiating',
  new: 'New',
}

export function isStage(value: unknown): value is Stage {
  return typeof value === 'string' && (STAGES as readonly string[]).includes(value)
}

export interface Contact {
  createdAt: Date
  /** Identifier of the chat in the Zapster API (`recipient.id` in webhooks). */
  id: string
  /** Set only by messages the contact sent. Replies require it in reply-only mode. */
  lastInboundAt: Date | null
  lastMessageAt: Date
  lastMessagePreview: string
  name: string | null
  phoneNumber: string | null
  /** Tenant boundary. Every query filters by it. */
  sessionId: string
  stage: Stage
}

/** What to show when the contact has no name on WhatsApp. */
export function contactDisplayName(contact: Pick<Contact, 'id' | 'name' | 'phoneNumber'>): string {
  const name = contact.name?.trim()
  if (name) return name

  return contact.phoneNumber ? `+${contact.phoneNumber}` : contact.id
}
