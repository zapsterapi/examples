import { STAGE_LABELS, STAGES, type Stage } from '@/core/entities/contact'
import { moveContactAction } from '@/server/actions'

import { Button } from '../components/button'

interface StageActionsProps {
  contactId: string
  current: Stage
}

/** One button per other stage. Plain forms, so it works without client JavaScript. */
export function StageActions({ contactId, current }: StageActionsProps) {
  return (
    <form action={moveContactAction} className="flex flex-wrap gap-1.5">
      <input name="contactId" type="hidden" value={contactId} />
      {STAGES.filter((stage) => stage !== current).map((stage) => (
        <Button
          aria-label={`Move to ${STAGE_LABELS[stage]}`}
          key={stage}
          name="stage"
          size="sm"
          type="submit"
          value={stage}
          variant="secondary"
        >
          {STAGE_LABELS[stage]}
        </Button>
      ))}
    </form>
  )
}
