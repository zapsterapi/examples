'use client'

import { useActionState } from 'react'

import { type Instance, isConnected } from '@/core/entities/instance'
import { chooseInstanceAction, type FormState } from '@/server/actions'

import { Badge } from '../components/badge'
import { Button } from '../components/button'

interface InstanceListProps {
  instances: Instance[]
}

const INITIAL_STATE: FormState = {}

export function InstanceList({ instances }: InstanceListProps) {
  const [state, action, pending] = useActionState(chooseInstanceAction, INITIAL_STATE)

  return (
    <div className="flex flex-col gap-3">
      <ul className="divide-y divide-border rounded-lg border border-border">
        {instances.map((instance) => {
          const connected = isConnected(instance)

          return (
            <li className="flex flex-wrap items-center justify-between gap-3 p-4" key={instance.id}>
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-bold">{instance.name}</p>
                <p className="truncate font-mono text-xs text-muted">{instance.id}</p>
              </div>
              <form action={action} className="flex items-center gap-3">
                <input name="instanceId" type="hidden" value={instance.id} />
                <input name="instanceName" type="hidden" value={instance.name} />
                <Badge tone={connected ? 'accent' : 'neutral'}>{instance.status}</Badge>
                <Button
                  disabled={pending || !connected}
                  size="sm"
                  title={connected ? undefined : 'Connect this instance first'}
                  type="submit"
                  variant={connected ? 'primary' : 'secondary'}
                >
                  Use this instance
                </Button>
              </form>
            </li>
          )
        })}
      </ul>
      <p aria-live="polite" className="min-h-4 text-xs text-error">
        {state.error ?? ''}
      </p>
    </div>
  )
}
