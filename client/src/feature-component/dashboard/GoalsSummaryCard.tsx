import React from 'react'
import { Bar } from '@/components/app/bits'
import { useCurrency } from '@/hooks/useCurrency'
import { dueLine, paceLabel, progressLine } from '@/feature-component/goal-tracker/goalText'
import type { Goal } from '@/types/goal'
import SummaryCard from './SummaryCard'

const SHOWN = 3
const PACE_ORDER = { overdue: 0, behind: 1, 'on-track': 2, none: 3, done: 4 }

/** The goals that need attention most, with what's really been done on each. */
const GoalsSummaryCard: React.FC<{ goals: Goal[]; isLoading: boolean }> = ({ goals, isLoading }) => {
  const { symbol } = useCurrency()
  const active = goals.filter((g) => !g.isCompleted)
  const shown = [...active].sort((a, b) => PACE_ORDER[a.progress.pace] - PACE_ORDER[b.progress.pace]).slice(0, SHOWN)
  const lagging = active.filter((g) => paceLabel(g)?.tone === 'warn').length

  return (
    <SummaryCard
      icon="goal"
      title="Goals"
      status={lagging ? { text: `${lagging} behind`, tone: 'warn' } : active.length ? { text: `${active.length} in progress`, tone: 'quiet' } : undefined}
      to="/goals-tracker"
      linkLabel={active.length ? 'See goals' : 'Set a goal'}
      tone="accent"
      isLoading={isLoading}
    >
      {shown.length === 0 ? (
        <p className="rounded-xl bg-grey-x100 px-4 py-5 text-sm text-muted-foreground">
          Save toward something or work through steps. Your progress shows here.
        </p>
      ) : (
        <ul className="space-y-3.5">
          {shown.map((goal) => (
            <li key={goal._id}>
              <span className="flex items-baseline justify-between gap-2 text-sm">
                <span className="truncate font-semibold">{goal.title}</span>
                <span className="shrink-0 text-xs font-semibold text-muted-foreground">{progressLine(goal, symbol)}</span>
              </span>
              <Bar pct={goal.progress.pct} color="var(--accent)" className="mt-1.5" />
              <span className="mt-1 block truncate text-xs text-muted-foreground">{dueLine(goal, symbol)}</span>
            </li>
          ))}
        </ul>
      )}
    </SummaryCard>
  )
}

export default GoalsSummaryCard
