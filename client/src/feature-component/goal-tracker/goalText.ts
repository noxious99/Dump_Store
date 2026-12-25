import type { Goal } from '@/types/goal'
import { fmtRound } from '@/utils/money'
import { relativeDay, shortDate } from '@/utils/dates'

// How a goal's state reads in words, the same on every screen.

export const paceLabel = (goal: Goal): { text: string; tone: 'good' | 'warn' } | null => {
  switch (goal.progress.pace) {
    case 'done': return { text: 'Done', tone: 'good' }
    case 'on-track': return { text: 'On track', tone: 'good' }
    case 'behind': return { text: 'Behind', tone: 'warn' }
    case 'overdue': return { text: 'Past due', tone: 'warn' }
    default: return null
  }
}

export const paceClass = { good: 'bg-success/10 text-success', warn: 'bg-warning/10 text-warning' }

/** What has been done so far. */
export const progressLine = (goal: Goal, symbol: string): string => {
  const { basis, saved, stepsDone, stepsTotal, pct } = goal.progress
  if (basis === 'money') return `${symbol}${fmtRound(saved)} of ${symbol}${fmtRound(goal.targetAmount ?? 0)}`
  if (basis === 'steps') return `${stepsDone} of ${stepsTotal} steps`
  if (basis === 'habits') return `${pct}% of check-ins kept`
  return 'No steps yet'
}

/** When it's due and what that takes. */
export const dueLine = (goal: Goal, symbol: string): string => {
  if (goal.isCompleted) return goal.completionDate ? `Finished ${shortDate(goal.completionDate)}` : 'Finished'
  if (!goal.targetDate) return 'No deadline'
  if (goal.progress.pace === 'overdue') return `Was due ${shortDate(goal.targetDate)}`
  const { monthlyNeeded } = goal.progress
  return monthlyNeeded
    ? `${symbol}${fmtRound(monthlyNeeded)} a month to finish by ${shortDate(goal.targetDate)}`
    : `Due ${shortDate(goal.targetDate)}, ${relativeDay(goal.targetDate)}`
}
