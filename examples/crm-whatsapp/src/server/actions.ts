'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { getContainer } from '@/container'
import { DomainError } from '@/core/errors'
import { PENDING_SESSION_TTL_SECONDS } from '@/infra/credentials/session-cookie'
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
    if (error.status === 401 || error.status === 403) {
      return 'The Zapster API rejected the token. Check it and try again.'
    }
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

async function requireDemo() {
  const container = await getContainer()

  if (!container.demo) redirect('/')

  return container.demo
}

/** Setup step 1: checks the pasted token and keeps it in the encrypted cookie. */
export async function connectTokenAction(_state: FormState, formData: FormData): Promise<FormState> {
  const demo = await requireDemo()
  const token = field(formData, 'token').trim()

  if (!token) return { error: 'Paste an API token to continue.' }

  try {
    // Listing instances is the cheapest call that proves the token works.
    await demo.listInstances(token, 1)
  } catch (error) {
    return { error: toMessage(error) }
  }

  await demo.sessionStore.write(
    { kind: 'pending', token },
    new Date(Date.now() + PENDING_SESSION_TTL_SECONDS * 1000),
  )

  redirect('/setup')
}

/** Setup step 2: registers the webhook of this session on the chosen instance. */
export async function chooseInstanceAction(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const demo = await requireDemo()
  const session = await demo.sessionStore.read()
  const instanceId = field(formData, 'instanceId')

  if (!session) redirect('/setup')
  if (session.kind === 'active') redirect('/')
  if (!instanceId) return { error: 'Choose an instance.' }

  try {
    await demo.cleanupExpiredSessions()
    const started = await demo.startSession({ instanceId, token: session.token })

    await demo.sessionStore.write(
      {
        instanceId,
        instanceName: field(formData, 'instanceName') || instanceId,
        kind: 'active',
        sessionId: started.sessionId,
        token: session.token,
        webhookId: started.webhookId,
      },
      started.expiresAt,
    )
  } catch (error) {
    return { error: toMessage(error) }
  }

  redirect('/')
}

/** Removes the webhook this session created, its data and the cookie. */
export async function signOutAction(): Promise<void> {
  const demo = await requireDemo()
  const session = await demo.sessionStore.read()
  let webhookRemoved = true

  if (session?.kind === 'active') {
    const result = await demo.endSession({
      instanceId: session.instanceId,
      sessionId: session.sessionId,
      token: session.token,
      webhookId: session.webhookId,
    })

    webhookRemoved = result.webhookRemoved
  }

  await demo.sessionStore.clear()
  redirect(webhookRemoved ? '/setup' : '/setup?notice=webhook-not-removed')
}
