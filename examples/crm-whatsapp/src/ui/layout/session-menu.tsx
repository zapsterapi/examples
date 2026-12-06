import { connection } from 'next/server'

import { getContainer } from '@/container'
import { signOutAction } from '@/server/actions'

import { Badge } from '../components/badge'
import { Button } from '../components/button'

/** Right side of the header: the current mode and, in demo mode, the sign out. */
export async function SessionMenu() {
  // Rendered per request, so the build never opens the database.
  await connection()

  const container = await getContainer()

  if (!container.demo) {
    return <Badge>self-hosted</Badge>
  }

  const session = await container.demo.sessionStore.read()

  if (session?.kind !== 'active') {
    return <Badge>demo</Badge>
  }

  return (
    <>
      <Badge>demo</Badge>
      <span className="hidden max-w-48 truncate font-mono text-xs text-muted sm:inline">
        {session.instanceName}
      </span>
      <form action={signOutAction}>
        <Button size="sm" type="submit" variant="secondary">
          Sign out
        </Button>
      </form>
    </>
  )
}
