'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { getContainer } from '@/container'
import { DomainError } from '@/core/errors'
import { ZapsterApiError } from '@/infra/zapster/http-client'

export interface FormState {
  error?: string
  /** Changes on every success, so the form can reset itself. */
  successId?: string
}

async function requireSession() {
  const container = await getContainer()
  const credentials = await container.credentials.getCredentials()

  if (!credentials) redirect('/setup')

  return { container, credentials }
}

function field(formData: FormData, name: string): string {
  const value = formData.get(name)
  return typeof value === 'string' ? value : ''
}

function toMessage(error: unknown): string {
  if (error instanceof DomainError) return error.message

  if (error instanceof ZapsterApiError) {
    if (error.status === 401) return 'The Zapster API rejected the token.'
    if (error.status === 429) return 'Too many requests. Wait a moment and try again.'
    return `The Zapster API refused the request (status ${error.status}).`
  }

  console.error('[action] unexpected failure')
  return 'Something went wrong. Try again.'
}

export async function moveContactAction(formData: FormData): Promise<void> {
  const { container, credentials } = await requireSession()

  await container.moveContact({
    contactId: field(formData, 'contactId'),
    sessionId: credentials.sessionId,
    stage: field(formData, 'stage'),
  })

  revalidatePath('/')
  revalidatePath(`/contacts/${encodeURIComponent(field(formData, 'contactId'))}`)
}

export async function sendReplyAction(_state: FormState, formData: FormData): Promise<FormState> {
  const { container, credentials } = await requireSession()
  const contactId = field(formData, 'contactId')

  try {
    await container.sendReply({ contactId, credentials, text: field(formData, 'text') })
  } catch (error) {
    return { error: toMessage(error) }
  }

  revalidatePath(`/contacts/${encodeURIComponent(contactId)}`)
  return { successId: crypto.randomUUID() }
}
