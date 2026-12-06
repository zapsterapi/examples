import Link from 'next/link'
import type { ReactNode } from 'react'

import { Logo } from '../brand/logo'

interface SiteHeaderProps {
  children?: ReactNode
}

export function SiteHeader({ children }: SiteHeaderProps) {
  return (
    <header className="border-b border-border">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link aria-label="Board" className="flex items-center gap-3" href="/">
          <Logo height={24} />
          <span className="hidden border-l border-border-light pl-3 font-mono text-xs text-muted sm:inline">
            crm example
          </span>
        </Link>
        {children ? <div className="flex items-center gap-3">{children}</div> : null}
      </div>
    </header>
  )
}
