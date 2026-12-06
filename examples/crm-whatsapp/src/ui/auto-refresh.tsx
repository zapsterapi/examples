'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

interface AutoRefreshProps {
  intervalMs?: number
}

/**
 * Re-renders the server components of the page on an interval while the tab
 * is visible, so new messages show up without a manual reload. Polling keeps
 * the server stateless; swap it for server-sent events if you need less delay.
 */
export function AutoRefresh({ intervalMs = 5000 }: AutoRefreshProps) {
  const router = useRouter()

  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') router.refresh()
    }, intervalMs)

    return () => clearInterval(timer)
  }, [intervalMs, router])

  return null
}
