import { cn } from '../cn'

interface AvatarProps {
  className?: string
  name: string
}

/** Up to two initials. Falls back to "#" for names without letters, such as phone numbers. */
export function getInitials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .map((word) => word.replace(/[^\p{L}]/gu, ''))
    .filter(Boolean)
  const first = words[0]?.[0] ?? ''
  const last = words.length > 1 ? (words[words.length - 1]?.[0] ?? '') : ''

  return (first + last).toUpperCase() || '#'
}

export function Avatar({ className, name }: AvatarProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-border-light bg-surface-light font-display text-xs font-bold text-foreground-muted',
        className,
      )}
    >
      {getInitials(name)}
    </span>
  )
}
