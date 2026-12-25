import React from 'react'
import type { Goal } from '@/types/goal'

const SHOWN = 6

/** Every goal as a jar that fills up, so progress compares at a glance. */
const GoalJars: React.FC<{ goals: Goal[]; onOpen: (id: string) => void }> = ({ goals, onOpen }) => (
  <ul className="flex h-full min-h-56 items-stretch gap-3">
    {goals.slice(0, SHOWN).map((goal) => {
      const { pct, basis } = goal.progress
      return (
        <li key={goal._id} className="min-w-0 max-w-40 flex-1">
          <button
            type="button"
            onClick={() => onOpen(goal._id)}
            aria-label={`${goal.title}, ${basis === 'none' ? 'not started' : `${pct}%`}`}
            className="group flex h-full w-full flex-col rounded-2xl text-left"
          >
            <span className="relative block w-full flex-1 overflow-hidden rounded-2xl bg-white/12 transition-colors group-hover:bg-white/20">
              <span className="animate-grow-y absolute inset-x-0 bottom-0 bg-white/85" style={{ height: `${pct}%` }} />
              {/* Above the fill, moving inside when it's nearly full */}
              <span
                className={`absolute inset-x-0 text-center text-xl font-extrabold tracking-tight ${pct >= 80 ? 'text-panel-goals' : 'text-white'}`}
                style={{ bottom: pct >= 80 ? `calc(${pct}% - 2.4rem)` : `calc(${pct}% + 0.4rem)` }}
              >
                {pct}%
              </span>
            </span>
            <span className="mt-2 block w-full truncate text-center text-xs font-semibold">{goal.title}</span>
          </button>
        </li>
      )
    })}
  </ul>
)

export default GoalJars
