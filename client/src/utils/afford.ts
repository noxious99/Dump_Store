import type { BudgetPace } from './budget'

// "Can I afford it?" answered from the budget. Framework-agnostic.

export type AffordAnswer =
  /** Fits in what's left for today. */
  | { verdict: 'today'; leftToday: number }
  /** Fits in the month if the days after take less. */
  | { verdict: 'month'; perDayBefore: number; perDayAfter: number; daysAfter: number }
  /** Would break into bills or the budget itself. */
  | { verdict: 'over'; short: number; breaksBills: boolean }

export const canAfford = (amount: number, pace: BudgetPace): AffordAnswer => {
  if (amount <= pace.leftToday) return { verdict: 'today', leftToday: pace.leftToday - amount }
  if (amount <= pace.free) {
    const daysAfter = Math.max(pace.daysLeft - 1, 0)
    return {
      verdict: 'month',
      perDayBefore: pace.perDayAfterToday,
      perDayAfter: daysAfter ? (pace.free - amount) / daysAfter : 0,
      daysAfter,
    }
  }
  // Once over budget, all of it is extra
  return { verdict: 'over', short: amount - pace.free, breaksBills: amount <= pace.left }
}
