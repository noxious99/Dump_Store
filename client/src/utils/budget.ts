import moment from 'moment'
import type { RecurringRule } from '@/types/expenseTracker'
import { dayKey, todayKey } from './dates'

// Budget pace, worked out the same way on Home and in Expenses.

export interface BudgetPace {
  hasBudget: boolean
  /** Negative once over budget. */
  left: number
  /** Bills still to come this month. Part of `left`, but already spoken for. */
  heldForBills: number
  /** What can really be spent: `left` without the bills, never below 0. */
  free: number
  isOver: boolean
  /** Share of the budget used, uncapped. */
  usedPct: number
  /** Share of the month gone. */
  timePct: number
  daysInMonth: number
  /** Days left including today; 0 for a past month. */
  daysLeft: number
  /** What today could take when what's free is shared evenly over the days left. */
  todayAllowance: number
  /** Allowance minus what today already took. Negative = over for today. */
  leftToday: number
  /** What each day after today can take. */
  perDayAfterToday: number
}

/** Expenses that will log themselves between tomorrow and the end of this month. */
export const billsStillDue = (rules: RecurringRule[], today = todayKey()): number => {
  const lastDay = moment(today).endOf('month')
  let total = 0
  for (const rule of rules) {
    if (!rule.isActive || rule.kind !== 'expense') continue
    const day = moment(dayKey(rule.nextRunDate))
    while (!day.isAfter(lastDay)) {
      const weekday = day.day()
      const runs =
        rule.frequency === 'weekdays' ? weekday !== 0 && weekday !== 6
        : rule.frequency === 'daily' && rule.daysOfWeek?.length ? rule.daysOfWeek.includes(weekday)
        : true
      // Today's run is already in the records
      if (runs && day.isAfter(today)) total += rule.amount
      if (rule.frequency === 'monthly') break
      day.add(rule.frequency === 'weekly' ? 7 : 1, 'days')
    }
  }
  return total
}

interface PaceInput {
  budget: number
  spent: number
  spentToday: number
  /** From `billsStillDue`; ignored for past months. */
  bills?: number
  month?: moment.Moment
}

export const budgetPace = ({ budget, spent, spentToday, bills = 0, month = moment() }: PaceInput): BudgetPace => {
  const now = moment()
  const isCurrent = month.isSame(now, 'month')
  const daysInMonth = month.daysInMonth()
  const daysLeft = isCurrent ? daysInMonth - now.date() + 1 : 0
  const left = budget - spent
  const heldForBills = isCurrent ? bills : 0
  const free = Math.max(left - heldForBills, 0)
  const todayAllowance = daysLeft > 0 ? Math.max((left - heldForBills + spentToday) / daysLeft, 0) : 0
  return {
    hasBudget: budget > 0,
    left,
    heldForBills,
    free,
    isOver: budget > 0 && left < 0,
    usedPct: budget > 0 ? Math.round((spent / budget) * 100) : 0,
    timePct: isCurrent ? Math.round((now.date() / daysInMonth) * 100) : 100,
    daysInMonth,
    daysLeft,
    todayAllowance,
    leftToday: todayAllowance - spentToday,
    perDayAfterToday: daysLeft > 1 ? free / (daysLeft - 1) : 0,
  }
}

/** Spending per day of the month, index 0 = the 1st. */
export const spendByDay = (records: { amount: number; date?: string; createdAt: string }[], month = moment()): number[] => {
  const days = Array<number>(month.daysInMonth()).fill(0)
  for (const record of records) {
    const date = moment(record.date || record.createdAt)
    if (date.isSame(month, 'month')) days[date.date() - 1] += record.amount
  }
  return days
}
