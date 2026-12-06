import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'

import { getContainer } from '@/container'
import { contactDisplayName, STAGE_LABELS } from '@/core/entities/contact'
import { MAX_REPLY_LENGTH } from '@/core/use-cases/send-reply'
import { AutoRefresh } from '@/ui/auto-refresh'
import { StageActions } from '@/ui/board/stage-actions'
import { Avatar } from '@/ui/components/avatar'
import { Badge } from '@/ui/components/badge'
import { Card } from '@/ui/components/card'
import { MessageList } from '@/ui/conversation/message-list'
import { ReplyForm } from '@/ui/conversation/reply-form'
import { formatPhoneNumber } from '@/ui/format'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Conversation' }

interface ContactPageProps {
  params: Promise<{ id: string }>
}

export default async function ContactPage({ params }: ContactPageProps) {
  const { id } = await params
  const contactId = decodeURIComponent(id)
  const container = await getContainer()
  const credentials = await container.credentials.getCredentials()

  if (!credentials) redirect('/setup')

  const contact = await container.getContact(credentials.sessionId, contactId)

  if (!contact) notFound()

  const messages = await container.listMessages(credentials.sessionId, contact.id)
  const name = contactDisplayName(contact)
  const replyBlocked = container.replyOnly && !contact.lastInboundAt

  return (
    <div className="mx-auto max-w-3xl">
      <AutoRefresh />
      <Link className="text-sm text-muted hover:text-foreground" href="/">
        ← Back to board
      </Link>

      <Card className="mt-4 flex flex-wrap items-center justify-between gap-4 p-4">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar className="size-11 text-sm" name={name} />
          <div className="min-w-0">
            <h1 className="truncate text-lg font-extrabold">{name}</h1>
            {contact.phoneNumber ? (
              <p className="font-mono text-xs text-muted">
                {formatPhoneNumber(contact.phoneNumber)}
              </p>
            ) : null}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Badge tone="accent">{STAGE_LABELS[contact.stage]}</Badge>
          <span className="text-xs text-muted">Move to</span>
          <StageActions contactId={contact.id} current={contact.stage} />
        </div>
      </Card>

      <Card className="mt-4 p-4 sm:p-6">
        <MessageList messages={messages} />
      </Card>

      <Card className="mt-4 p-4">
        <ReplyForm
          contactId={contact.id}
          disabledReason={
            replyBlocked ? 'You can only reply to contacts who sent a message first.' : undefined
          }
          maxLength={MAX_REPLY_LENGTH}
        />
      </Card>
    </div>
  )
}
