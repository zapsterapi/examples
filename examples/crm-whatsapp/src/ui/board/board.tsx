import { type Contact, STAGE_LABELS, STAGES, type Stage } from '@/core/entities/contact'

import { Badge } from '../components/badge'
import { ContactCard } from './contact-card'

interface BoardProps {
  contacts: Contact[]
}

function groupByStage(contacts: Contact[]): Record<Stage, Contact[]> {
  const groups: Record<Stage, Contact[]> = { closed: [], negotiating: [], new: [] }

  for (const contact of contacts) {
    groups[contact.stage].push(contact)
  }

  return groups
}

export function Board({ contacts }: BoardProps) {
  const groups = groupByStage(contacts)

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {STAGES.map((stage) => (
        <section
          aria-labelledby={`stage-${stage}`}
          className="rounded-xl border border-border bg-background p-3"
          key={stage}
        >
          <header className="flex items-center justify-between px-1 pb-3">
            <h2 className="text-sm font-bold" id={`stage-${stage}`}>
              {STAGE_LABELS[stage]}
            </h2>
            <Badge tone={stage === 'new' && groups[stage].length > 0 ? 'accent' : 'neutral'}>
              {groups[stage].length}
            </Badge>
          </header>
          <div className="flex flex-col gap-3">
            {groups[stage].map((contact) => (
              <ContactCard contact={contact} key={contact.id} />
            ))}
            {groups[stage].length === 0 ? (
              <p className="rounded-lg border border-dashed border-border px-3 py-8 text-center text-xs text-muted">
                No contacts in this stage
              </p>
            ) : null}
          </div>
        </section>
      ))}
    </div>
  )
}
