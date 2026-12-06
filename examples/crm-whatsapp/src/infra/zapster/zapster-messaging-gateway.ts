import 'server-only'

import { z } from 'zod'

import type { Credentials } from '@/core/entities/credentials'
import type {
  MessagingGateway,
  SendTextInput,
  SentMessage,
} from '@/core/ports/messaging-gateway'

import type { ZapsterHttpClient } from './http-client'

/** Response of `POST /wa/messages` for an immediate message. */
const sendMessageResponse = z.object({ message_id: z.string().min(1) })

/**
 * Sends messages through the Zapster API.
 * Endpoint reference: https://developer.zapsterapi.com (Messages > Send).
 */
export class ZapsterMessagingGateway implements MessagingGateway {
  constructor(private readonly request: ZapsterHttpClient) {}

  async sendText(credentials: Credentials, input: SendTextInput): Promise<SentMessage> {
    const response = await this.request<unknown>({
      body: {
        instance_id: credentials.instanceId,
        recipient: input.recipient,
        text: input.text,
      },
      method: 'POST',
      path: '/wa/messages',
      token: credentials.token,
    })

    return { id: sendMessageResponse.parse(response).message_id }
  }
}
