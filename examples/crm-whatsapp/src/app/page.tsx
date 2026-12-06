import { redirect } from 'next/navigation'

import { getContainer } from '@/container'
import { AutoRefresh } from '@/ui/auto-refresh'
import { Board } from '@/ui/board/board'
import { EmptyState } from '@/ui/components/empty-state'

export const dynamic = 'force-dynamic'

export default async function BoardPage() {
  const container = await getContainer()
  const credentials = await container.credentials.getCredentials()

  if (!credentials) redirect('/setup')

  const contacts = await container.listContacts(credentials.sessionId)

  return (
    <>
      <AutoRefresh />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Contacts</h1>
          <p className="mt-1 text-sm text-foreground-muted">
            People who wrote to your WhatsApp number, organized by stage.
          </p>
        </div>
      </div>
      {contacts.length === 0 ? (
        <EmptyState
          description="When someone sends a message to your connected WhatsApp number, the contact shows up here in the New column."
          title="No contacts yet"
        />
      ) : (
        <Board contacts={contacts} />
      )}
    </>
  )
}
