export type MessageDirection = 'inbound' | 'outbound'

export interface Message {
  contactId: string
  direction: MessageDirection
  /** Message id from the Zapster API. Unique per session. */
  id: string
  sentAt: Date
  sessionId: string
  /** Text or caption. Null for media without a caption. */
  text: string | null
  /** Message type reported by the API, such as `text`, `image` or `audio`. */
  type: string
}

const PREVIEW_LENGTH = 120

/** One-line summary used on the board card. */
export function messagePreview(message: Pick<Message, 'text' | 'type'>): string {
  const text = message.text?.replace(/\s+/g, ' ').trim()
  if (!text) return `[${message.type}]`

  return text.length > PREVIEW_LENGTH ? `${text.slice(0, PREVIEW_LENGTH - 1)}…` : text
}
