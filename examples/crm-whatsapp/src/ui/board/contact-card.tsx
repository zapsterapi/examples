import Link from 'next/link'

import { type Contact, contactDisplayName } from '@/core/entities/contact'

import { Avatar } from '../components/avatar'
import { Card } from '../components/card'
import { formatDateTime, formatPhoneNumber } from '../format'
import { StageActions } from './stage-actions'

interface ContactCardProps {
  contact: Contact
}

export function ContactCard({ contact }: ContactCardProps) {
  const name = contactDisplayName(contact)

  return (
    <Card className="p-4 transition-colors hover:border-border-light">
      <Link
        className="flex items-start gap-3"
        href={`/contacts/${encodeURIComponent(contact.id)}`}
      >
        <Avatar name={name} />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2">
            <span className="truncate font-display text-sm font-bold">{name}</span>
            <time
              className="shrink-0 font-mono text-[11px] text-muted"
              dateTime={contact.lastMessageAt.toISOString()}
            >
              {formatDateTime(contact.lastMessageAt)}
            </time>
          </span>
          {contact.phoneNumber ? (
            <span className="block font-mono text-xs text-muted">
              {formatPhoneNumber(contact.phoneNumber)}
            </span>
          ) : null}
          <span className="mt-2 line-clamp-2 block text-sm text-foreground-muted">
            {contact.lastMessagePreview}
          </span>
        </span>
      </Link>
      <div className="mt-4 flex items-center gap-2 border-t border-border pt-3">
        <span className="text-xs text-muted">Move to</span>
        <StageActions contactId={contact.id} current={contact.stage} />
      </div>
    </Card>
  )
}
