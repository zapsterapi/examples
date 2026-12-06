'use client'

import { useActionState, useEffect, useRef } from 'react'

import { type FormState, sendReplyAction } from '@/server/actions'

import { Button } from '../components/button'

interface ReplyFormProps {
  contactId: string
  /** When set, the form is disabled and this text explains why. */
  disabledReason?: string
  maxLength: number
}

const INITIAL_STATE: FormState = {}

export function ReplyForm({ contactId, disabledReason, maxLength }: ReplyFormProps) {
  const [state, action, pending] = useActionState(sendReplyAction, INITIAL_STATE)
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    if (state.successId) formRef.current?.reset()
  }, [state.successId])

  const disabled = pending || Boolean(disabledReason)

  return (
    <form action={action} className="flex flex-col gap-3" ref={formRef}>
      <input name="contactId" type="hidden" value={contactId} />
      <label className="sr-only" htmlFor="reply-text">
        Reply
      </label>
      <textarea
        className="min-h-24 w-full resize-y rounded-md border border-border-light bg-background px-3 py-2.5 text-sm placeholder:text-muted disabled:opacity-50"
        disabled={Boolean(disabledReason)}
        id="reply-text"
        maxLength={maxLength}
        name="text"
        placeholder="Write a reply"
        required
      />
      <div className="flex items-center justify-between gap-3">
        <p aria-live="polite" className="text-xs text-error">
          {state.error ?? disabledReason ?? ''}
        </p>
        <Button disabled={disabled} type="submit">
          {pending ? 'Sending' : 'Send reply'}
        </Button>
      </div>
    </form>
  )
}
