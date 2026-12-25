import React from 'react'
import moment from 'moment'
import { ChevronRight } from 'lucide-react'
import HeroPanel, { HeroStats } from '@/components/app/HeroPanel'
import { useCurrency } from '@/hooks/useCurrency'
import type { BudgetPace } from '@/utils/budget'
import { fmtRound, fmtShort } from '@/utils/money'
import type { CarryOverBudget } from '@/types/expenseTracker'

interface DailyPulseProps {
  pace: BudgetPace
  /** Spending per day of this month, index 0 = the 1st. */
  days: number[]
  habitsDone: number
  habitsTotal: number
  iouNet: number
  carryOver?: CarryOverBudget | null
  onCopyBudget: () => void
  onSetBudget: () => void
  onCheckPrice: () => void
  onOpenBills: () => void
  isLoading: boolean
}

/**
 * Each day's spending as a tick, today brightest, days to come as dots. With
 * room to spare it becomes a full chart: the daily share as a line, and the
 * amount on hover.
 */
const MonthTrace: React.FC<{ days: number[]; perDay: number }> = ({ days, perDay }) => {
  const { symbol } = useCurrency()
  const today = moment().date()
  const spentDays = days.slice(0, today).filter((n) => n > 0)
  const average = spentDays.length ? spentDays.reduce((a, b) => a + b, 0) / spentDays.length : 0
  // One rent day would flatten all the others, so tall days stop at the top
  const ceiling = (perDay || average) * 2.5 || 1

  return (
    // An empty month has nothing to chart; the row of ticks is enough on a phone
    <div className={`mt-5 lg:flex-1 lg:flex-col ${spentDays.length > 0 || perDay > 0 ? 'lg:flex' : 'lg:hidden'}`}>
      <div className="relative h-12 lg:h-auto lg:min-h-32 lg:flex-1">
        {perDay > 0 && (
          <div aria-hidden className="pointer-events-none absolute inset-x-0 hidden border-t border-dashed border-white/45 lg:block" style={{ bottom: `${(perDay / ceiling) * 100}%` }} />
        )}
        <div
          role="img"
          aria-label={`Spending on each day of ${moment().format('MMMM')} so far`}
          className="absolute inset-0 flex items-end gap-[3px] lg:gap-1.5"
        >
          {days.map((amount, i) => {
            const day = i + 1
            if (day > today) return <span key={day} className="h-1 flex-1 rounded-full bg-white/20" />
            const height = amount > 0 ? Math.max(Math.min(amount / ceiling, 1) * 100, 14) : 8
            return (
              <span key={day} className="group relative flex h-full flex-1 items-end">
                <span
                  className={`animate-grow-y w-full rounded-full lg:rounded-md ${amount > 0 ? '' : 'lg:max-h-1'} ${day === today ? 'bg-white' : 'bg-white/45 lg:transition-colors lg:group-hover:bg-white/80'}`}
                  style={{ height: `${height}%` }}
                />
                {/* These stop short of their real height, so they say it */}
                {amount > ceiling && (
                  <span className="absolute inset-x-0 bottom-full hidden pb-1 text-center text-xs font-semibold lg:block">{symbol}{fmtShort(amount)}</span>
                )}
                <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-foreground px-2.5 py-1.5 text-xs text-background lg:group-hover:block">
                  {day} {moment().format('MMM')} <span className="font-bold">{symbol}{fmtRound(amount)}</span>
                </span>
              </span>
            )
          })}
        </div>
      </div>
      <div className="mt-1.5 flex justify-between text-[11px] text-white/70 lg:text-xs">
        <span>1 {moment().format('MMM')}</span>
        {perDay > 0 && (
          <span className="hidden items-center gap-2 text-white/85 lg:flex">
            <span aria-hidden className="w-6 border-t border-dashed border-white/70" />
            {symbol}{fmtRound(perDay)} a day is your plan
          </span>
        )}
        <span>{days.length} {moment().format('MMM')}</span>
      </div>
    </div>
  )
}

const heroButton = 'inline-flex h-11 items-center justify-center rounded-xl px-4 text-sm font-bold transition-colors'

/** The answer to "can I spend today?", with the month behind it. */
const DailyPulse: React.FC<DailyPulseProps> = ({
  pace, days, habitsDone, habitsTotal, iouNet, carryOver, onCopyBudget, onSetBudget, onCheckPrice, onOpenBills, isLoading,
}) => {
  const { symbol } = useCurrency()
  const money = (n: number) => `${symbol}${fmtRound(Math.abs(n))}`
  const spentToday = days[moment().date() - 1] ?? 0
  const isOverToday = pace.leftToday < 0

  const { label, value, caption } = !pace.hasBudget
    ? { label: 'Spent today', value: money(spentToday), caption: 'Set a budget to see what you can spend each day' }
    : pace.isOver
      ? { label: 'Over budget this month', value: money(pace.left), caption: `${pace.daysLeft} ${pace.daysLeft === 1 ? 'day' : 'days'} until it starts again` }
      : pace.free === 0 && pace.heldForBills > 0
        ? {
            label: 'Left to spend today',
            value: money(0),
            caption: pace.heldForBills > pace.left
              ? `Bills still due come to ${money(pace.heldForBills - pace.left)} more than what's left`
              : 'What is left this month is needed for bills',
          }
      : isOverToday
        ? {
            label: "Over today's share",
            value: money(pace.leftToday),
            caption: pace.daysLeft > 1 ? `Keep to ${money(pace.perDayAfterToday)} a day from tomorrow and you're fine` : 'Still inside your budget for the month',
          }
        : {
            label: 'Left to spend today',
            value: money(pace.leftToday),
            caption: spentToday > 0 ? `${money(spentToday)} spent so far today` : 'Nothing spent yet today',
          }

  return (
    <HeroPanel
      tone="money"
      className="h-full"
      label={label}
      value={value}
      caption={caption}
      isLoading={isLoading}
      corner={
        !isLoading && pace.hasBudget && !pace.isOver && (
          <button type="button" onClick={onCheckPrice} className="-mr-1 inline-flex h-9 items-center rounded-full bg-white/15 px-3.5 text-sm font-semibold transition-colors hover:bg-white/25">
            Can I afford it?
          </button>
        )
      }
    >
      {!isLoading && pace.hasBudget && !pace.isOver && pace.heldForBills > 0 && (
        <button type="button" onClick={onOpenBills} className="mt-1 inline-flex min-h-8 items-center gap-1 text-left text-sm text-white/80 hover:text-white">
          {money(pace.heldForBills)} kept aside for bills this month
          <ChevronRight className="h-4 w-4 shrink-0" />
        </button>
      )}
      {!isLoading && !pace.hasBudget && (
        <div className="mt-4 flex flex-wrap gap-2">
          {carryOver && (
            <button type="button" onClick={onCopyBudget} className={`${heroButton} bg-white text-panel-money hover:bg-white/90`}>
              Use last budget, {money(carryOver.amount)}
            </button>
          )}
          <button type="button" onClick={onSetBudget} className={`${heroButton} ${carryOver ? 'bg-white/15 hover:bg-white/25' : 'bg-white text-panel-money hover:bg-white/90'}`}>
            {carryOver ? 'Set another' : 'Set a monthly budget'}
          </button>
        </div>
      )}
      <MonthTrace days={days} perDay={pace.hasBudget ? (pace.left + days.reduce((a, b) => a + b, 0)) / pace.daysInMonth : 0} />
      <HeroStats
        items={[
          { label: 'Habits today', value: habitsTotal ? `${habitsDone} of ${habitsTotal}` : 'None due' },
          { label: iouNet < 0 ? 'You owe overall' : "You're owed overall", value: money(iouNet) },
        ]}
      />
    </HeroPanel>
  )
}

export default DailyPulse
