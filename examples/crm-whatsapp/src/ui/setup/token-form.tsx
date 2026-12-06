'use client'

import { useActionState } from 'react'

import { connectTokenAction, type FormState } from '@/server/actions'

import { Button } from '../components/button'

const INITIAL_STATE: FormState = {}

export function TokenForm() {
  const [state, action, pending] = useActionState(connectTokenAction, INITIAL_STATE)

  return (
    <form action={action} className="flex flex-col gap-3">
      <label className="text-sm font-medium" htmlFor="token">
        API token
      </label>
      <input
        autoComplete="off"
        className="h-11 w-full rounded-md border border-border-light bg-background px-3 font-mono text-sm placeholder:text-muted"
        id="token"
        name="token"
        placeholder="Paste a test token"
        required
        spellCheck={false}
        type="password"
      />
      <p aria-live="polite" className="min-h-4 text-xs text-error">
        {state.error ?? ''}
      </p>
      <Button className="self-start" disabled={pending} type="submit">
        {pending ? 'Checking token' : 'Continue'}
      </Button>
    </form>
  )
}
