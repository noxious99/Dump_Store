import React, { useState } from 'react'
import { useDispatch } from 'react-redux'
import moment from 'moment'
import AppSheet from '@/components/app/AppSheet'
import LoadError from '@/components/app/LoadError'
import { chip, primaryButton } from '@/components/app/styles'
import { CategoryIcon } from '@/components/CategoryIcon'
import { useCurrency } from '@/hooks/useCurrency'
import { useGoals } from '@/hooks/useGoals'
import { useRecap } from '@/hooks/useRecap'
import { dataChanged, openAdd } from '@/store/uiSlice'
import type { AppDispatch } from '@/store/store'
import { fmtRound } from '@/utils/money'
import { shortDate } from '@/utils/dates'
import { buildRecap, leftoverMovedTo, leftoverNote } from '@/utils/recap'

const Fact: React.FC<{ label: string; detail?: string; children: React.ReactNode }> = ({ label, detail, children }) => (
  <div className="flex items-baseline justify-between gap-4 py-3">
    <dt className="min-w-0 text-sm">
      {label}
      {detail && <span className="block truncate text-xs capitalize text-muted-foreground">{detail}</span>}
    </dt>
    <dd className="shrink-0 text-sm font-bold">{children}</dd>
  </div>
)

const ReviewBody: React.FC<{ month: moment.Moment; onDone: () => void }> = ({ month, onDone }) => {
  const dispatch = useDispatch<AppDispatch>()
  const { symbol } = useCurrency()
  const { goals, isLoading: goalsLoading, addMoney } = useGoals()
  const { data, hasFailed, retry } = useRecap(month)
  const [pickedGoal, setPickedGoal] = useState('')
  const [isBusy, setIsBusy] = useState(false)
  const money = (n: number) => `${symbol}${fmtRound(Math.abs(n))}`

  if (hasFailed && !data) return <LoadError onRetry={() => void retry()} />
  if (!data || goalsLoading) {
    return (
      <div aria-busy aria-label="Loading" className="space-y-3 pb-4">
        <div className="skeleton h-28 rounded-2xl" />
        <div className="skeleton h-48 rounded-2xl" />
      </div>
    )
  }

  const recap = buildRecap(month, data.details, data.before, goals)
  const before = month.clone().subtract(1, 'month').format('MMMM')
  const difference = recap.spent - recap.spentBefore
  const isOver = recap.budget > 0 && recap.spent > recap.budget

  // Only the month that just ended: older leftovers are long spent
  const isLatest = month.isSame(moment().subtract(1, 'month'), 'month')
  const savings = goals.filter((g) => g.kind === 'save' && !g.isCompleted)
  const movedTo = leftoverMovedTo(month, goals)
  const goal = savings.find((g) => g._id === pickedGoal) ?? savings[0]
  const amount = goal ? Math.min(Math.floor(recap.leftover), goal.progress.remaining ?? recap.leftover) : 0

  return (
    <div className="pb-2">
      <p className="text-3xl font-extrabold tracking-tight">{money(recap.spent)}</p>
      <p className="mt-1 text-sm text-muted-foreground">
        {recap.budget > 0
          ? isOver
            ? `Spent, ${money(recap.spent - recap.budget)} over your budget`
            : `Spent, ${money(recap.leftover)} under your budget`
          : 'Spent in total'}
        {recap.spentBefore > 0 && difference !== 0 && `. ${money(difference)} ${difference > 0 ? 'more' : 'less'} than ${before}.`}
      </p>

      {isLatest && movedTo && (
        <p className="mt-4 rounded-2xl bg-success/10 px-4 py-3 text-sm font-semibold text-success">
          What was left went to {movedTo.title}.
        </p>
      )}
      {isLatest && !movedTo && recap.leftover >= 1 && (
        <section className="mt-4 rounded-2xl border border-border p-4">
          <h3 className="text-base font-bold">Put what's left to use</h3>
          {goal && amount > 0 ? (
            <>
              <p className="mt-0.5 text-sm text-muted-foreground">Add your unspent budget to a goal.</p>
              {savings.length > 1 && (
                <div role="group" aria-label="Goal" className="mt-3 flex flex-wrap gap-2">
                  {savings.slice(0, 5).map((g) => (
                    <button key={g._id} type="button" aria-pressed={g === goal} onClick={() => setPickedGoal(g._id)} className={chip(g === goal)}>
                      <span className="max-w-40 truncate">{g.title}</span>
                    </button>
                  ))}
                </div>
              )}
              <button
                type="button"
                disabled={isBusy}
                onClick={async () => {
                  setIsBusy(true)
                  if (await addMoney(goal, amount, leftoverNote(month))) dispatch(dataChanged())
                  setIsBusy(false)
                }}
                className={`${primaryButton} mt-3 h-auto min-h-12 w-full py-2`}
              >
                Add {money(amount)} to {goal.title}
              </button>
            </>
          ) : (
            <>
              <p className="mt-0.5 text-sm text-muted-foreground">Start a savings goal and add your unspent budget to it.</p>
              <button
                type="button"
                onClick={() => {
                  onDone()
                  dispatch(openAdd('goal'))
                }}
                className={`${primaryButton} mt-3 w-full`}
              >
                Start a goal
              </button>
            </>
          )}
        </section>
      )}

      <dl className="mt-4 divide-y divide-border">
        {recap.income > 0 && <Fact label="Income">{money(recap.income)}</Fact>}
        {recap.savedToGoals > 0 && <Fact label="Saved to goals">{money(recap.savedToGoals)}</Fact>}
        <Fact label="Days with no spending">{recap.noSpendDays} of {recap.daysInMonth}</Fact>
        {recap.biggest && (
          <Fact label="Biggest expense" detail={`${recap.biggest.note || recap.biggest.category?.name}, ${shortDate(recap.biggest.date)}`}>
            {money(recap.biggest.amount)}
          </Fact>
        )}
      </dl>

      {recap.changes.length > 0 && recap.spentBefore > 0 && (
        <section className="mt-5">
          <h3 className="text-sm font-bold">What changed since {before}</h3>
          <ul className="mt-1 divide-y divide-border">
            {recap.changes.map((change) => {
              const delta = change.amount - change.before
              return (
                <li key={change.name} className="flex items-center gap-3 py-3">
                  <CategoryIcon name={change.name} size={20} />
                  <span className="min-w-0 flex-1 truncate text-sm capitalize">{change.name}</span>
                  <span className="text-sm">
                    <span className="font-bold">{money(delta)}</span> {delta > 0 ? 'more' : 'less'}
                  </span>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </div>
  )
}

/** One finished month in plain facts, with a place to put what's left over. */
const MonthReviewSheet: React.FC<{ month: moment.Moment; open: boolean; onOpenChange: (open: boolean) => void }> = ({
  month, open, onOpenChange,
}) => (
  <AppSheet open={open} onOpenChange={onOpenChange} title={`${month.format('MMMM')} in review`}>
    <ReviewBody month={month} onDone={() => onOpenChange(false)} />
  </AppSheet>
)

export default MonthReviewSheet
