import type { ReactNode } from 'react'

import { cn } from '../cn'

interface NoticeProps {
  children: ReactNode
  title: string
  tone?: 'neutral' | 'warn'
}

export function Notice({ children, title, tone = 'neutral' }: NoticeProps) {
  return (
    <div
      className={cn(
        'rounded-lg border p-4 text-sm',
        tone === 'warn' ? 'border-warn/30 bg-warn/10' : 'border-border-light bg-surface-light',
      )}
      role="note"
    >
      <p className="font-display font-bold">{title}</p>
      <div className="mt-1.5 space-y-1.5 text-foreground-muted">{children}</div>
    </div>
  )
}
