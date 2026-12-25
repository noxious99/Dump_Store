import React from 'react'
import { useCurrency } from '@/hooks/useCurrency'
import type { IouTotals, PersonBalance } from '@/utils/ious'
import { fmtRound } from '@/utils/money'
import SummaryCard from './SummaryCard'

const SHOWN = 3

const IouSummaryCard: React.FC<{ totals: IouTotals; people: PersonBalance[]; isLoading: boolean }> = ({ totals, people, isLoading }) => {
  const { symbol } = useCurrency()
  const open = people.filter((p) => p.net !== 0)

  return (
    <SummaryCard
      icon="iou"
      title="IOUs"
      status={totals.overdue ? { text: `${totals.overdue} overdue`, tone: 'warn' } : undefined}
      to="/iou-tracker"
      linkLabel={open.length ? 'See IOUs' : 'Add an IOU'}
      tone="secondary"
      isLoading={isLoading}
    >
      <dl className="grid grid-cols-2 gap-2">
        <div className="rounded-xl bg-grey-x100 px-3.5 py-3">
          <dt className="text-xs text-muted-foreground">Owed to you</dt>
          <dd className="mt-0.5 text-xl font-extrabold tracking-tight text-success">{symbol}{fmtRound(totals.owedToYou)}</dd>
        </div>
        <div className="rounded-xl bg-grey-x100 px-3.5 py-3">
          <dt className="text-xs text-muted-foreground">You owe</dt>
          <dd className="mt-0.5 text-xl font-extrabold tracking-tight text-error">{symbol}{fmtRound(totals.youOwe)}</dd>
        </div>
      </dl>
      {open.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">Nobody owes anybody right now.</p>
      ) : (
        <ul className="mt-2 divide-y divide-border">
          {open.slice(0, SHOWN).map((person) => (
            <li key={person.key} className="flex items-center justify-between gap-3 py-2.5 text-sm">
              <span className="truncate font-semibold">{person.name}</span>
              <span className="shrink-0 text-muted-foreground">
                {person.net > 0 ? 'owes you' : 'you owe'}{' '}
                <span className={`font-bold ${person.net > 0 ? 'text-success' : 'text-error'}`}>{symbol}{fmtRound(Math.abs(person.net))}</span>
              </span>
            </li>
          ))}
          {open.length > SHOWN && <li className="pt-2.5 text-xs text-muted-foreground">and {open.length - SHOWN} more</li>}
        </ul>
      )}
    </SummaryCard>
  )
}

export default IouSummaryCard
