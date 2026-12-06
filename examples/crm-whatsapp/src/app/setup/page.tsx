import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import { getContainer } from '@/container'
import type { InstancePage } from '@/core/entities/instance'
import { signOutAction } from '@/server/actions'
import { Button } from '@/ui/components/button'
import { Card } from '@/ui/components/card'
import { InstanceList } from '@/ui/setup/instance-list'
import { Notice } from '@/ui/setup/notice'
import { TokenForm } from '@/ui/setup/token-form'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Setup' }

/** Page size of `GET /wa/instances` when `per_page` is not sent. */
const PAGE_SIZE = 20
const TOKENS_URL = 'https://app.zapsterapi.com/tokens'

interface SetupPageProps {
  searchParams: Promise<{ notice?: string; page?: string }>
}

function parsePage(value: string | undefined): number {
  const page = Number(value)
  return Number.isInteger(page) && page > 0 ? page : 1
}

export default async function SetupPage({ searchParams }: SetupPageProps) {
  const container = await getContainer()

  if (!container.demo) redirect('/')

  const { demo } = container
  const params = await searchParams
  const session = await demo.sessionStore.read()

  if (session?.kind === 'active') redirect('/')

  const page = parsePage(params.page)
  let instances: InstancePage | null = null
  let loadFailed = false

  if (session?.kind === 'pending') {
    try {
      instances = await demo.listInstances(session.token, page)
    } catch {
      loadFailed = true
    }
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <div>
        <p className="font-mono text-xs text-primary">demo setup</p>
        <h1 className="mt-2 text-3xl font-extrabold">Connect a WhatsApp number</h1>
        <p className="mt-2 text-foreground-muted">
          Try the CRM with one of your Zapster instances. Contacts who write to that number show up
          on the board, and you can reply to them from here.
        </p>
      </div>

      {params.notice === 'webhook-not-removed' ? (
        <Notice title="The demo webhook could not be removed" tone="warn">
          <p>
            Your data in this demo was deleted, but the Zapster API did not confirm the removal of
            the webhook named &quot;crm-whatsapp example (demo session)&quot;. Remove it in your
            Zapster dashboard.
          </p>
        </Notice>
      ) : null}

      {demo.appUrlIsLocal ? (
        <Notice title="APP_URL is not a public HTTPS address" tone="warn">
          <p>
            Webhooks cannot reach this app, so no message will arrive. Start a tunnel and set{' '}
            <code className="font-mono text-xs">APP_URL</code> to its HTTPS address. The README has
            the steps.
          </p>
        </Notice>
      ) : null}

      {instances ? (
        <Card className="flex flex-col gap-4 p-5">
          <div>
            <h2 className="text-lg font-bold">Choose an instance</h2>
            <p className="mt-1 text-sm text-foreground-muted">
              The demo adds one webhook of its own to the instance you choose and removes it when
              you sign out. Your existing webhooks are not changed.
            </p>
          </div>
          {instances.instances.length > 0 ? (
            <InstanceList instances={instances.instances} />
          ) : (
            <p className="text-sm text-muted">This account has no instances on this page.</p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <nav aria-label="Pages" className="flex items-center gap-3 text-sm">
              {page > 1 ? (
                <Link className="text-primary hover:underline" href={`/setup?page=${page - 1}`}>
                  Previous
                </Link>
              ) : null}
              {page * PAGE_SIZE < instances.total ? (
                <Link className="text-primary hover:underline" href={`/setup?page=${page + 1}`}>
                  Next
                </Link>
              ) : null}
              <span className="font-mono text-xs text-muted">
                {instances.total} {instances.total === 1 ? 'instance' : 'instances'}
              </span>
            </nav>
            <form action={signOutAction}>
              <Button size="sm" type="submit" variant="ghost">
                Use another token
              </Button>
            </form>
          </div>
        </Card>
      ) : (
        <Card className="flex flex-col gap-4 p-5">
          {loadFailed ? (
            <p className="text-sm text-error">
              The instances could not be loaded with that token. Paste it again.
            </p>
          ) : null}
          <TokenForm />
        </Card>
      )}

      <Notice title="Use a test token">
        <p>
          The token is kept only in an encrypted cookie in your browser for up to 24 hours. It is
          never written to the database or to logs.
        </p>
        <p>
          You can revoke it at any time at{' '}
          <a className="text-primary hover:underline" href={TOKENS_URL} rel="noopener" target="_blank">
            app.zapsterapi.com/tokens
          </a>
          . Signing out deletes your contacts and messages from this demo.
        </p>
      </Notice>

      <p className="text-xs text-muted">
        This demo is reply-only: it cannot start a conversation or message people who did not write
        to you first.
      </p>
    </div>
  )
}
