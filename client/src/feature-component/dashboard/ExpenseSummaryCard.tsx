import React from 'react'
import { ChevronRight, Repeat } from 'lucide-react'
import { Bar } from '@/components/app/bits'
import { CategoryIcon } from '@/components/CategoryIcon'
import { useCurrency } from '@/hooks/useCurrency'
import type { BudgetPace } from '@/utils/budget'
import { fmtRound, fmtShort } from '@/utils/money'
import type { TopCategoryItem } from '@/types/expenseTracker'
import SummaryCard from './SummaryCard'

interface ExpenseSummaryCardProps {
  spent: number
  income: number
  budget: number
  pace: BudgetPace
  topCategories: TopCategoryItem[]
  /** Entries this month that logged themselves. */
  autoLogged: number
  onOpenRecurring: () => void
  isLoading: boolean
}

const ExpenseSummaryCard: React.FC<ExpenseSummaryCardProps> = ({
  spent, income, budget, pace, topCategories, autoLogged, onOpenRecurring, isLoading,
}) => {
  const { symbol } = useCurrency()
  const status = pace.isOver
    ? { text: 'Over budget', tone: 'bad' as const }
    : pace.hasBudget && pace.usedPct >= 70 && pace.usedPct > pace.timePct
      ? { text: `${pace.usedPct}% used`, tone: 'warn' as const }
      : undefined

  return (
    <SummaryCard icon="expense" title="Expenses" status={status} to="/expense-tracker" linkLabel="See expenses" tone="primary" isLoading={isLoading}>
      <p>
        <span className="text-2xl font-extrabold tracking-tight">{symbol}{fmtRound(spent)}</span>
        <span className="ml-1.5 text-sm text-muted-foreground">
          {pace.hasBudget ? `of ${symbol}${fmtRound(budget)}` : 'spent this month'}
        </span>
      </p>
      {pace.hasBudget && <Bar pct={pace.usedPct} color={pace.isOver ? 'var(--error)' : 'var(--primary)'} className="mt-2.5" />}
      {topCategories.length > 0 && (
        <ul className="mt-3.5 grid grid-cols-3 gap-2">
          {topCategories.slice(0, 3).map((category) => (
            <li key={category.categoryId} className="flex min-w-0 flex-col items-center rounded-xl bg-grey-x100 px-1 py-2.5">
              <CategoryIcon name={category.name} size={20} />
              <span className="mt-1 text-xs font-bold">{symbol}{fmtShort(category.amount)}</span>
              <span className="w-full truncate text-center text-[11px] capitalize text-muted-foreground">{category.name}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 flex justify-between text-sm">
        <span className="text-muted-foreground">Income this month</span>
        <span className="font-bold">{symbol}{fmtRound(income)}</span>
      </p>
      {autoLogged > 0 && (
        <button type="button" onClick={onOpenRecurring} className="mt-1 flex h-8 items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
          <Repeat className="h-3.5 w-3.5" />
          {autoLogged} {autoLogged === 1 ? 'entry' : 'entries'} logged automatically
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      )}
    </SummaryCard>
  )
}

export default ExpenseSummaryCard
