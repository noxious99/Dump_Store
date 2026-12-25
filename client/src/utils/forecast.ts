import moment from 'moment'
import type { Goal } from '@/types/goal'
import { dayKey, todayKey } from './dates'

// When a savings goal gets there, going by how it has been filled so far.
// Framework-agnostic.

/** Less history than this says nothing about a habit. */
const MIN_DAYS = 14
const MAX_YEARS = 10

export interface GoalForecast {
  perMonth: number
  /** YYYY-MM-DD */
  date: string
}

export const goalForecast = (goal: Goal, today = todayKey()): GoalForecast | null => {
  const remaining = goal.progress.remaining ?? 0
  if (goal.kind !== 'save' || goal.isCompleted || remaining <= 0 || goal.contributions.length < 2) return null

  const byDate = [...goal.contributions].sort((a, b) => a.date.localeCompare(b.date))
  const start = moment(dayKey(byDate[0].date))
  const days = moment(today).diff(start, 'days')
  if (days < MIN_DAYS) return null

  // The first entry is what they began with, not something saved since
  const perDay = byDate.slice(1).reduce((sum, c) => sum + c.amount, 0) / days
  if (perDay <= 0) return null
  const date = moment(today).add(Math.ceil(remaining / perDay), 'days')
  if (!date.isValid() || date.diff(moment(today), 'years') >= MAX_YEARS) return null
  return { perMonth: perDay * 30.4, date: date.format('YYYY-MM-DD') }
}
