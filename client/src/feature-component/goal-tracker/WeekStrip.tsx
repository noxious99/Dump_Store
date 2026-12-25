import React from 'react'
import { lastWeek } from '@/utils/habits'
import type { Task } from '@/types/goal'

/** The last seven days of a habit. Pass onToggle to let missed days be fixed. */
const WeekStrip: React.FC<{ task: Task; onToggle?: (day: string) => void }> = ({ task, onToggle }) => (
  <div className="flex justify-between gap-1">
    {lastWeek(task).map((day) => {
      const dot = (
        <span
          className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
            day.isDone ? 'bg-accent text-white' : day.isActive ? 'bg-grey-x200 text-muted-foreground' : 'text-muted-foreground/50'
          }`}
        >
          {day.letter}
        </span>
      )
      return onToggle ? (
        <button
          key={day.key}
          type="button"
          disabled={!day.isActive}
          aria-pressed={day.isDone}
          aria-label={day.key}
          onClick={() => onToggle(day.key)}
          className="flex h-10 flex-1 items-center justify-center"
        >
          {dot}
        </button>
      ) : (
        <span key={day.key}>{dot}</span>
      )
    })}
  </div>
)

export default WeekStrip
