import React, { useState } from 'react'
import { useDispatch } from 'react-redux'
import { CircleAlert, CircleCheck, Gauge } from 'lucide-react'
import AppSheet from '@/components/app/AppSheet'
import AmountLayout from '@/feature-component/add/AmountLayout'
import { useCurrency } from '@/hooks/useCurrency'
import { openAdd } from '@/store/uiSlice'
import type { AppDispatch } from '@/store/store'
import { canAfford } from '@/utils/afford'
import { evaluateAmount } from '@/utils/amount'
import type { BudgetPace } from '@/utils/budget'
import { goalForecast } from '@/utils/forecast'
import { fmtRound } from '@/utils/money'
import type { Goal } from '@/types/goal'

interface AffordProps {
  pace: BudgetPace
  goals: Goal[]
  onDone: () => void
}

const AffordBody: React.FC<AffordProps> = ({ pace, goals, onDone }) => {
  const dispatch = useDispatch<AppDispatch>()
  const { symbol } = useCurrency()
  const [amount, setAmount] = useState('')
  const [error, setError] = useState('')
  const total = evaluateAmount(amount) ?? 0
  const money = (n: number) => `${symbol}${fmtRound(n)}`
  const answer = total > 0 ? canAfford(total, pace) : null

  const explain = () => {
    if (!answer) return null
    if (answer.verdict === 'today') {
      return {
        icon: <CircleCheck className="h-6 w-6 text-success" />,
        title: 'Yes, it fits in today',
        body: `You'd still have ${money(answer.leftToday)} left for today.`,
      }
    }
    if (answer.verdict === 'month') {
      return {
        icon: <Gauge className="h-6 w-6 text-warning" />,
        title: 'Yes, if you slow down after',
        body: answer.daysAfter
          ? `The next ${answer.daysAfter === 1 ? 'day' : `${answer.daysAfter} days`} would have ${money(answer.perDayAfter)} a day instead of ${money(answer.perDayBefore)}.`
          : 'It takes most of what is left this month.',
      }
    }
    return {
      icon: <CircleAlert className="h-6 w-6 text-error" />,
      title: 'Not from this month',
      body: answer.breaksBills
        ? `You'd be ${money(answer.short)} short for bills that are still due.`
        : `It would put you ${money(answer.short)} over your budget. It starts again in ${pace.daysLeft} ${pace.daysLeft === 1 ? 'day' : 'days'}.`,
    }
  }
  const result = explain()

  // The same money seen as time, for the goal being filled fastest
  const goal = goals
    .map((g) => ({ title: g.title, perMonth: goalForecast(g)?.perMonth ?? 0 }))
    .sort((a, b) => b.perMonth - a.perMonth)[0]
  const goalDays = goal?.perMonth ? Math.round((total / goal.perMonth) * 30.4) : 0

  return (
    <AmountLayout
      value={amount}
      onChange={(value) => {
        setAmount(value)
        setError('')
      }}
      amountLabel="Price"
      submitLabel="Bought it, add expense"
      onSubmit={() => {
        if (total <= 0) return setError('Enter the price first')
        onDone()
        dispatch(openAdd({ type: 'expense', amount: total }))
      }}
      error={error}
    >
      <div aria-live="polite" className="min-h-28">
        {result ? (
          <div className="flex gap-3 rounded-2xl bg-grey-x100 p-4">
            <span className="shrink-0">{result.icon}</span>
            <div className="min-w-0">
              <p className="text-base font-bold">{result.title}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">{result.body}</p>
              {goalDays >= 1 && (
                <p className="mt-2 text-sm text-muted-foreground">
                  It equals {goalDays === 1 ? 'a day' : `${goalDays} days`} of saving for {goal.title}.
                </p>
              )}
            </div>
          </div>
        ) : (
          <p className="pt-2 text-center text-sm text-muted-foreground">
            Enter a price to see what it does to the rest of your month.
          </p>
        )}
      </div>
    </AmountLayout>
  )
}

/** Check a price against today, the month and the bills before buying. */
const AffordSheet: React.FC<Omit<AffordProps, 'onDone'> & { open: boolean; onOpenChange: (open: boolean) => void }> = ({
  open, onOpenChange, ...props
}) => (
  <AppSheet open={open} onOpenChange={onOpenChange} title="Can I afford it?" bare>
    <AffordBody {...props} onDone={() => onOpenChange(false)} />
  </AppSheet>
)

export default AffordSheet
