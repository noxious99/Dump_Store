import moment from 'moment'

// Budget pace, worked out the same way on Home and in Expenses.

export interface BudgetPace {
  hasBudget: boolean
  /** Negative once over budget. */
  left: number
  isOver: boolean
  /** Share of the budget used, uncapped. */
  usedPct: number
  /** Share of the month gone. */
  timePct: number
  daysInMonth: number
  /** Days left including today; 0 for a past month. */
  daysLeft: number
  /** What today could take when the rest of the month is shared evenly. */
  todayAllowance: number
  /** Allowance minus what today already took. Negative = over for today. */
  leftToday: number
  /** What each day after today can take. */
  perDayAfterToday: number
}

export const budgetPace = (budget: number, spent: number, spentToday: number, month = moment()): BudgetPace => {
  const now = moment()
  const isCurrent = month.isSame(now, 'month')
  const daysInMonth = month.daysInMonth()
  const daysLeft = isCurrent ? daysInMonth - now.date() + 1 : 0
  const left = budget - spent
  const todayAllowance = daysLeft > 0 ? Math.max((left + spentToday) / daysLeft, 0) : 0
  return {
    hasBudget: budget > 0,
    left,
    isOver: budget > 0 && left < 0,
    usedPct: budget > 0 ? Math.round((spent / budget) * 100) : 0,
    timePct: isCurrent ? Math.round((now.date() / daysInMonth) * 100) : 100,
    daysInMonth,
    daysLeft,
    todayAllowance,
    leftToday: todayAllowance - spentToday,
    perDayAfterToday: daysLeft > 1 ? Math.max(left / (daysLeft - 1), 0) : 0,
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
