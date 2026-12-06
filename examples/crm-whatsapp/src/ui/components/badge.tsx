import type { ReactNode } from 'react'

import { cn } from '../cn'

type BadgeTone = 'neutral' | 'accent' | 'warn'

interface BadgeProps {
  children: ReactNode
  className?: string
  tone?: BadgeTone
}

const TONES: Record<BadgeTone, string> = {
  accent: 'border-primary/30 bg-primary-soft text-primary',
  neutral: 'border-border-light bg-surface-light text-foreground-muted',
  warn: 'border-warn/30 bg-warn/10 text-warn',
}

export function Badge({ children, className, tone = 'neutral' }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-sm border px-2 py-0.5 font-mono text-[11px] leading-4',
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
