import type { Message } from '@/core/entities/message'

import { cn } from '../cn'
import { formatDateTime } from '../format'

interface MessageListProps {
  messages: Message[]
}

/**
 * A neutral conversation log. Replies sit on the right with a thin accent
 * border. It deliberately does not look like a chat app.
 */
export function MessageList({ messages }: MessageListProps) {
  if (messages.length === 0) {
    return <p className="py-10 text-center text-sm text-muted">No messages yet.</p>
  }

  return (
    <ol className="flex flex-col gap-3">
      {messages.map((message) => {
        const outbound = message.direction === 'outbound'

        return (
          <li
            className={cn('flex flex-col gap-1', outbound ? 'items-end' : 'items-start')}
            key={message.id}
          >
            <div
              className={cn(
                'max-w-[80%] rounded-lg border px-3.5 py-2.5 text-sm break-words whitespace-pre-wrap',
                outbound
                  ? 'border-primary/30 bg-surface-light'
                  : 'border-border bg-surface',
              )}
            >
              {message.text ?? (
                <span className="font-mono text-xs text-muted">[{message.type}]</span>
              )}
            </div>
            <span className="font-mono text-[11px] text-muted">
              {outbound ? 'You' : 'Contact'} · {formatDateTime(message.sentAt)}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
