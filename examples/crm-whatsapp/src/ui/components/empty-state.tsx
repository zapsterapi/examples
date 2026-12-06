import type { ReactNode } from 'react'

interface EmptyStateProps {
  children?: ReactNode
  description: string
  title: string
}

export function EmptyState({ children, description, title }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center rounded-lg border border-dashed border-border-light px-6 py-12 text-center">
      <h2 className="text-lg font-bold">{title}</h2>
      <p className="mt-2 max-w-md text-sm text-foreground-muted">{description}</p>
      {children ? <div className="mt-6 w-full max-w-xl">{children}</div> : null}
    </div>
  )
}
