export type DomainErrorCode =
  | 'contact_not_found'
  | 'empty_message'
  | 'invalid_stage'
  | 'message_too_long'
  | 'reply_only'

/** An expected failure with a message that is safe to show to the user. */
export class DomainError extends Error {
  constructor(
    readonly code: DomainErrorCode,
    message: string,
  ) {
    super(message)
    this.name = 'DomainError'
  }
}
