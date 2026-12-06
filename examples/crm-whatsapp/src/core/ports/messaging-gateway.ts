import type { Credentials } from '../entities/credentials'

export interface SendTextInput {
  recipient: string
  text: string
}

export interface SentMessage {
  /** Id returned by the API for the accepted message. */
  id: string
}

/** Outbound side of the Zapster API, as the domain needs it. */
export interface MessagingGateway {
  sendText(credentials: Credentials, input: SendTextInput): Promise<SentMessage>
}
