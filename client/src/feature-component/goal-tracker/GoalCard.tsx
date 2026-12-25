import React from 'react'
import { ChevronRight, Plus } from 'lucide-react'
import { Bar, Panel } from '@/components/app/bits'
import Check from '@/components/app/Check'
import { useCurrency } from '@/hooks/useCurrency'
import type { Goal } from '@/types/goal'
import { dueLine, paceClass, paceLabel, progressLine } from './goalText'

interface GoalCardProps {
  goal: Goal
  onOpen: () => void
  onAddMoney: () => void
  onToggleStep: (stepId: string) => void
}

/** A goal with its next action on it, so progress never needs a second screen. */
const GoalCard: React.FC<GoalCardProps> = ({ goal, onOpen, onAddMoney, onToggleStep }) => {
  const { symbol } = useCurrency()
  const { basis, pct, timePct } = goal.progress
  const pace = paceLabel(goal)
  const nextStep = goal.steps.find((s) => !s.isCompleted)
  const allStepsDone = basis === 'steps' && !nextStep

  return (
    <Panel className="flex flex-col p-4">
      <button type="button" onClick={onOpen} className="-m-1 rounded-xl p-1 text-left">
        <span className="flex items-center justify-between gap-2">
          <span className="truncate text-base font-bold">{goal.title}</span>
          {pace ? (
            <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${paceClass[pace.tone]}`}>{pace.text}</span>
          ) : (
            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
          )}
        </span>
        <span className="mt-1 flex items-baseline justify-between gap-2">
          <span className="text-sm font-semibold">{progressLine(goal, symbol)}</span>
          {basis !== 'none' && basis !== 'habits' && <span className="text-sm font-bold text-accent">{pct}%</span>}
        </span>
        {basis !== 'none' && (
          <span className="relative mt-2 block">
            <Bar pct={pct} color="var(--accent)" />
            {/* Where today falls between start and deadline */}
            {!goal.isCompleted && timePct !== null && basis !== 'habits' && timePct > 0 && timePct < 100 && (
              <span aria-hidden className="absolute -top-0.5 h-3 w-0.5 rounded-full bg-foreground" style={{ left: `${timePct}%` }} />
            )}
          </span>
        )}
        <span className="mt-2 block text-xs text-muted-foreground">{dueLine(goal, symbol)}</span>
      </button>

      {!goal.isCompleted && (
        <div className="mt-auto pt-3">
          {goal.kind === 'save' ? (
            <button
              type="button"
              onClick={onAddMoney}
              className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-accent/10 text-sm font-bold text-accent transition-colors hover:bg-accent/15"
            >
              <Plus className="h-4 w-4" strokeWidth={2.6} />
              Add money
            </button>
          ) : nextStep ? (
            <div className="flex h-11 items-center rounded-xl bg-grey-x100 pr-3">
              <Check checked={false} onChange={() => onToggleStep(nextStep._id)} label={`Mark ${nextStep.title} done`} />
              <span className="truncate text-sm">{nextStep.title}</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpen}
              className="flex h-11 w-full items-center justify-center rounded-xl bg-accent/10 text-sm font-bold text-accent transition-colors hover:bg-accent/15"
            >
              {allStepsDone ? 'Finish goal' : basis === 'habits' ? 'See habits' : 'Add steps or habits'}
            </button>
          )}
        </div>
      )}
    </Panel>
  )
}

export default GoalCard
