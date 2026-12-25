import React from 'react'
import { Flame } from 'lucide-react'
import Check from '@/components/app/Check'
import { habitStatus, habitStreak, isDoneOn } from '@/utils/habits'
import { todayKey } from '@/utils/dates'
import type { Task } from '@/types/goal'

interface HabitRowProps {
  task: Task
  /** Which goal it belongs to, where that isn't obvious. */
  goalTitle?: string
  onToggle: () => void
  children?: React.ReactNode
}

const HabitRow: React.FC<HabitRowProps> = ({ task, goalTitle, onToggle, children }) => {
  const isDone = isDoneOn(task, todayKey())
  return (
    <div className="flex items-center gap-1 py-1.5 pl-1.5 pr-4">
      <Check checked={isDone} onChange={onToggle} label={`${task.title}, done today`} />
      <div className="min-w-0 flex-1">
        <p className={`truncate text-sm font-semibold ${isDone ? 'text-muted-foreground' : ''}`}>{task.title}</p>
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          {habitStreak(task) >= 2 && <Flame className="h-3.5 w-3.5 text-accent" />}
          <span className="truncate">{goalTitle ? `${habitStatus(task)}, for ${goalTitle}` : habitStatus(task)}</span>
        </p>
      </div>
      {children}
    </div>
  )
}

export default HabitRow
