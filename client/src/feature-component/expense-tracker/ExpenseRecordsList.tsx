import React, { useMemo, useState } from 'react'
import moment from 'moment'
import { CalendarRange, ChevronDown, X } from 'lucide-react'
import type { DateRange } from 'react-day-picker'
import Segmented from '@/components/app/Segmented'
import { Panel } from '@/components/app/bits'
import { useCurrency } from '@/hooks/useCurrency'
import { fmtRound } from '@/utils/money'
import type { ExpenseRecord, IncomeRecord, LedgerEntry } from '@/types/expenseTracker'
import DateFilterSheet, { rangeLabel } from './DateFilterSheet'
import EntryRow from './EntryRow'
import { entryDate } from './RecordDetailSheet'

interface ExpenseRecordsListProps {
  month: moment.Moment
  expenses: ExpenseRecord[]
  incomes: IncomeRecord[]
  onOpen: (entry: LedgerEntry) => void
}

type Tab = 'expense' | 'income'

interface Day {
  key: string
  date: moment.Moment
  entries: LedgerEntry[]
  total: number
}

const sum = (entries: LedgerEntry[]) => entries.reduce((total, e) => total + e.record.amount, 0)

const groupByDay = (entries: LedgerEntry[]): Day[] => {
  const days = new Map<string, LedgerEntry[]>()
  for (const entry of entries) {
    const key = entryDate(entry).format('YYYY-MM-DD')
    days.set(key, [...(days.get(key) ?? []), entry])
  }
  return [...days.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([key, list]) => ({
      key,
      date: moment(key),
      entries: list.sort((a, b) => entryDate(b).valueOf() - entryDate(a).valueOf()),
      total: sum(list),
    }))
}

const dayLabel = (date: moment.Moment): string => {
  const today = moment().startOf('day')
  if (date.isSame(today, 'day')) return 'Today'
  if (date.isSame(today.clone().subtract(1, 'day'), 'day')) return 'Yesterday'
  return date.format('ddd D MMM')
}

const inRange = (entry: LedgerEntry, range: DateRange | undefined): boolean =>
  !range?.from || entryDate(entry).isBetween(moment(range.from).startOf('day'), moment(range.to ?? range.from).endOf('day'), undefined, '[]')

/**
 * The month's records by day. Weeks before this one fold into a single line
 * with their total, so the current week stays on screen.
 */
const ExpenseRecordsList: React.FC<ExpenseRecordsListProps> = ({ month, expenses, incomes, onOpen }) => {
  const { symbol } = useCurrency()
  const [tab, setTab] = useState<Tab>('expense')
  const [range, setRange] = useState<DateRange | undefined>()
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  // Weeks flipped away from their default open or closed state
  const [flipped, setFlipped] = useState<Set<string>>(new Set())

  const entries = useMemo<LedgerEntry[]>(
    () =>
      tab === 'expense'
        ? expenses.map((record) => ({ kind: 'expense', record }))
        : incomes.map((record) => ({ kind: 'income', record })),
    [tab, expenses, incomes]
  )
  const isFiltering = Boolean(range?.from)
  const days = useMemo(() => groupByDay(entries.filter((e) => inRange(e, range))), [entries, range])

  const thisWeek = moment().startOf('week')
  const weekKey = (day: Day) => day.date.clone().startOf('week').format('YYYY-MM-DD')
  const foldsWeeks = tab === 'expense' && !isFiltering
  const openDays = foldsWeeks ? days.filter((d) => !d.date.isBefore(thisWeek)) : days
  const weeks = new Map<string, Day[]>()
  if (foldsWeeks) {
    for (const day of days.filter((d) => d.date.isBefore(thisWeek))) {
      weeks.set(weekKey(day), [...(weeks.get(weekKey(day)) ?? []), day])
    }
  }
  // With nothing logged this week yet, the latest one with records opens instead
  const defaultOpen = openDays.length === 0 ? [...weeks.keys()][0] : undefined

  const renderDay = (day: Day) => (
    <div key={day.key}>
      <p className="flex justify-between px-4 pb-1 pt-4 text-xs font-semibold text-muted-foreground">
        <span>{dayLabel(day.date)}</span>
        <span>{symbol}{fmtRound(day.total)}</span>
      </p>
      {day.entries.map((entry) => <EntryRow key={entry.record._id} entry={entry} onOpen={() => onOpen(entry)} />)}
    </div>
  )

  return (
    <section>
      <div className="mb-3 flex items-center gap-2">
        <Segmented<Tab>
          label="Records"
          options={[{ value: 'expense', label: 'Expenses' }, { value: 'income', label: 'Income' }]}
          value={tab}
          onChange={setTab}
          className="flex-1 bg-grey-x200/70"
        />
        {isFiltering ? (
          <span className="flex h-12 items-center rounded-xl bg-primary/10 text-sm font-semibold text-primary">
            <button type="button" onClick={() => setIsFilterOpen(true)} className="h-full pl-3.5 pr-1">{rangeLabel(range!)}</button>
            <button type="button" onClick={() => setRange(undefined)} aria-label="Clear date filter" className="h-full pl-1 pr-3">
              <X className="h-4 w-4" />
            </button>
          </span>
        ) : (
          <button
            type="button"
            onClick={() => setIsFilterOpen(true)}
            aria-label="Filter by date"
            className="flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-card hover:bg-grey-x100"
          >
            <CalendarRange className="h-5 w-5" />
          </button>
        )}
      </div>

      <Panel className="overflow-hidden pb-1">
        {days.length === 0 && (
          <p className="px-4 pb-6 pt-7 text-center text-sm text-muted-foreground">
            {isFiltering
              ? 'Nothing on these dates.'
              : tab === 'expense'
                ? `No expenses in ${month.format('MMMM')} yet.`
                : `No income in ${month.format('MMMM')} yet.`}
          </p>
        )}
        {openDays.map(renderDay)}
        {[...weeks.entries()].map(([key, weekDays]) => {
          const isOpen = flipped.has(key) ? key !== defaultOpen : key === defaultOpen
          const first = weekDays[weekDays.length - 1].date
          const last = weekDays[0].date
          const count = weekDays.reduce((n, d) => n + d.entries.length, 0)
          return (
            <div key={key} className="mt-1 border-t border-border first:mt-0 first:border-0">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() =>
                  setFlipped((prev) => {
                    const next = new Set(prev)
                    if (!next.delete(key)) next.add(key)
                    return next
                  })
                }
                className="flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-grey-x100"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">
                    {first.isSame(last, 'day') ? last.format('D MMM') : `${first.format('D')} to ${last.format('D MMM')}`}
                  </span>
                  <span className="text-xs text-muted-foreground">{count} {count === 1 ? 'expense' : 'expenses'}</span>
                </span>
                <span className="text-sm font-bold">{symbol}{fmtRound(weekDays.reduce((n, d) => n + d.total, 0))}</span>
                <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${isOpen ? 'rotate-180' : ''}`} />
              </button>
              {isOpen && <div className="border-t border-border pb-2">{weekDays.map(renderDay)}</div>}
            </div>
          )
        })}
      </Panel>

      <DateFilterSheet
        open={isFilterOpen}
        onOpenChange={setIsFilterOpen}
        month={month}
        range={range}
        onApply={setRange}
        countIn={(draft) => entries.filter((e) => inRange(e, draft)).length}
      />
    </section>
  )
}

export default ExpenseRecordsList
