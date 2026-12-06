import { randomUUID } from 'node:crypto'

import { describe, expect, it, vi } from 'vitest'

import type { MessagingGateway } from '../ports/messaging-gateway'
import { makeContact, makeCredentials } from '../testing/factories'
import {
  InMemoryContactRepository,
  InMemoryMessageRepository,
} from '../testing/in-memory-repositories'
import { MAX_REPLY_LENGTH, sendReply } from './send-reply'

async function makeSut(options: { lastInboundAt?: Date | null; replyOnly?: boolean } = {}) {
  const credentials = makeCredentials()
  const contacts = new InMemoryContactRepository()
  const messages = new InMemoryMessageRepository()
  const sentId = randomUUID()
  const now = new Date('2026-01-10T13:00:00.000Z')
  const gateway = {
    sendText: vi.fn<MessagingGateway['sendText']>().mockResolvedValue({ id: sentId }),
  }
  const contact = makeContact({
    sessionId: credentials.sessionId,
    ...('lastInboundAt' in options ? { lastInboundAt: options.lastInboundAt ?? null } : {}),
  })
  await contacts.save(contact)

  const reply = (text: string, contactId = contact.id) =>
    sendReply(
      { contacts, gateway, messages, now: () => now, replyOnly: options.replyOnly ?? true },
      { contactId, credentials, text },
    )

  return { contact, contacts, credentials, gateway, messages, now, reply, sentId }
}

describe('sendReply', () => {
  it('sends the trimmed text to the phone number of the contact', async () => {
    const { contact, credentials, gateway, reply } = await makeSut()
    const text = `reply ${randomUUID()}`

    await reply(`  ${text}  `)

    expect(gateway.sendText).toHaveBeenCalledWith(credentials, {
      recipient: contact.phoneNumber,
      text,
    })
  })

  it('falls back to the contact id when the phone number is hidden', async () => {
    const { contact, contacts, gateway, reply } = await makeSut()
    await contacts.save({ ...contact, phoneNumber: null })

    await reply('hello')

    expect(gateway.sendText.mock.calls[0]?.[1].recipient).toBe(contact.id)
  })

  it('stores the reply in the conversation and updates the preview', async () => {
    const { contact, contacts, messages, now, reply, sentId } = await makeSut()
    const text = `reply ${randomUUID()}`

    await reply(text)

    const stored = await messages.listByContact(contact.sessionId, contact.id)
    const updated = await contacts.findById(contact.sessionId, contact.id)
    expect(stored).toEqual([
      expect.objectContaining({ direction: 'outbound', id: sentId, sentAt: now, text }),
    ])
    expect(updated).toMatchObject({ lastMessageAt: now, lastMessagePreview: text })
    expect(updated?.lastInboundAt).toEqual(contact.lastInboundAt)
  })

  it('rejects an empty message without calling the API', async () => {
    const { gateway, reply } = await makeSut()

    await expect(reply('   ')).rejects.toMatchObject({ code: 'empty_message' })
    expect(gateway.sendText).not.toHaveBeenCalled()
  })

  it('rejects a message above the length limit', async () => {
    const { gateway, reply } = await makeSut()

    await expect(reply('a'.repeat(MAX_REPLY_LENGTH + 1))).rejects.toMatchObject({
      code: 'message_too_long',
    })
    expect(gateway.sendText).not.toHaveBeenCalled()
  })

  it('rejects an unknown contact', async () => {
    const { gateway, reply } = await makeSut()

    await expect(reply('hello', randomUUID())).rejects.toMatchObject({ code: 'contact_not_found' })
    expect(gateway.sendText).not.toHaveBeenCalled()
  })

  it('refuses to message a contact who never wrote first in reply-only mode', async () => {
    const { gateway, reply } = await makeSut({ lastInboundAt: null, replyOnly: true })

    await expect(reply('hello')).rejects.toMatchObject({ code: 'reply_only' })
    expect(gateway.sendText).not.toHaveBeenCalled()
  })

  it('allows it when reply-only mode is off', async () => {
    const { gateway, reply } = await makeSut({ lastInboundAt: null, replyOnly: false })

    await reply('hello')

    expect(gateway.sendText).toHaveBeenCalledTimes(1)
  })

  it('stores nothing when the API refuses the message', async () => {
    const { gateway, messages, reply } = await makeSut()
    gateway.sendText.mockRejectedValue(new Error('api down'))

    await expect(reply('hello')).rejects.toThrow('api down')
    expect(messages.items.size).toBe(0)
  })
})
