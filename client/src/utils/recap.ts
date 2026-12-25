import moment from 'moment'
import type { ExpenseDetails, ExpenseRecord } from '@/types/expenseTracker'
import type { Goal } from '@/types/goal'
import { spendByDay } from './budget'

// One finished month in a few plain facts. Framework-agnostic.

export interface CategoryChange {
  name: string
  amount: number
  before: number
}

export interface MonthRecap {
  spent: number
  spentBefore: number
  income: number
  budget: number
  /** Under budget: what's left over. 0 without a budget or when over it. */
  leftover: number
  noSpendDays: number
  daysInMonth: number
  biggest: ExpenseRecord | null
  /** Categories that moved the most against the month before, biggest first. */
  changes: CategoryChange[]
  savedToGoals: number
}

const totalsByCategory = (records: ExpenseRecord[]) => {
  const totals = new Map<string, number>()
  for (const { category, amount } of records) {
    const name = category?.name ?? 'Other'
    totals.set(name, (totals.get(name) ?? 0) + amount)
  }
  return totals
}

export const buildRecap = (month: moment.Moment, details: ExpenseDetails, before: ExpenseDetails, goals: Goal[]): MonthRecap => {
  const records = details.expenseRecords ?? []
  const spent = details.totalSpend?.amount ?? 0
  const budget = details.monthlyBudget?.amount ?? 0
  const now = totalsByCategory(records)
  const then = totalsByCategory(before.expenseRecords ?? [])

  const changes = [...new Set([...now.keys(), ...then.keys()])]
    .map((name) => ({ name, amount: now.get(name) ?? 0, before: then.get(name) ?? 0 }))
    .filter((c) => c.amount !== c.before)
    .sort((a, b) => Math.abs(b.amount - b.before) - Math.abs(a.amount - a.before))
    .slice(0, 3)

  return {
    spent,
    spentBefore: before.totalSpend?.amount ?? 0,
    income: details.totalIncome?.amount ?? 0,
    budget,
    leftover: budget > 0 ? Math.max(budget - spent, 0) : 0,
    noSpendDays: spendByDay(records, month).filter((n) => n === 0).length,
    daysInMonth: month.daysInMonth(),
    biggest: records.reduce<ExpenseRecord | null>((top, r) => (!top || r.amount > top.amount ? r : top), null),
    changes,
    savedToGoals: goals
      .flatMap((goal) => goal.contributions)
      .filter((c) => moment.utc(c.date).format('YYYY-MM') === month.format('YYYY-MM'))
      .reduce((sum, c) => sum + c.amount, 0),
  }
}

/** Marks money moved from a month's leftover budget, so it's offered only once. */
export const leftoverNote = (month: moment.Moment): string => `Left over from ${month.format('MMMM YYYY')}`

export const leftoverMovedTo = (month: moment.Moment, goals: Goal[]): Goal | undefined =>
  goals.find((goal) => goal.contributions.some((c) => c.note === leftoverNote(month)))
