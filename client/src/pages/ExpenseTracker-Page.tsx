import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import moment from 'moment'
import { CalendarCheck, ChartColumn, ChevronLeft, ChevronRight, Repeat, Search } from 'lucide-react'
import HeroPanel, { HeroStats } from '@/components/app/HeroPanel'
import LoadError from '@/components/app/LoadError'
import { PageHeader, Panel } from '@/components/app/bits'
import { pageShell, smallButton } from '@/components/app/styles'
import BudgetSheet from '@/feature-component/expense-tracker/BudgetSheet'
import CategoryBudgets from '@/feature-component/expense-tracker/CategoryBudgets'
import ExpenseRecordsList from '@/feature-component/expense-tracker/ExpenseRecordsList'
import ExpenseTrackerSkeleton from '@/feature-component/expense-tracker/ExpenseTrackerSkeleton'
import MonthReviewSheet from '@/feature-component/expense-tracker/MonthReviewSheet'
import RecordDetailSheet from '@/feature-component/expense-tracker/RecordDetailSheet'
import RecurringManager from '@/feature-component/expense-tracker/RecurringManager'
import SearchField from '@/feature-component/expense-tracker/SearchField'
import SearchResults from '@/feature-component/expense-tracker/SearchResults'
import SearchSheet from '@/feature-component/expense-tracker/SearchSheet'
import SpendCurve from '@/feature-component/expense-tracker/SpendCurve'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useCurrency } from '@/hooks/useCurrency'
import { useIsMobile } from '@/hooks/useIsMobile'
import { useMonth } from '@/hooks/useMonth'
import { useRecordSearch } from '@/hooks/useRecordSearch'
import { useRecurring } from '@/hooks/useRecurring'
import { selectDataVersion } from '@/store/uiSlice'
import axiosInstance from '@/utils/axiosInstance'
import { billsStillDue, budgetPace, spendByDay } from '@/utils/budget'
import { fmtRound } from '@/utils/money'
import type { CategoryOption, LedgerEntry } from '@/types/expenseTracker'

// The chart library is most of this page's weight, so it waits for Trends to open
const AnalyticsSheet = React.lazy(() => import('@/feature-component/expense-tracker/AnalyticsSheet'))

type OpenSheet = 'budget' | 'recurring' | 'analytics' | 'search' | 'review' | null

/** Select can't hold an empty value. */
const ANY = 'any'

const heroButton = 'inline-flex h-11 items-center justify-center rounded-xl px-4 text-sm font-bold transition-colors'

const ExpenseTracker: React.FC = () => {
  const { symbol } = useCurrency()
  const [month, setMonth] = useState(() => moment().startOf('month'))
  const [sheet, setSheet] = useState<OpenSheet>(null)
  const [entry, setEntry] = useState<LedgerEntry | null>(null)
  const [categories, setCategories] = useState<CategoryOption[]>([])
  const dataVersion = useSelector(selectDataVersion)
  const recurring = useRecurring()
  const isMobile = useIsMobile()
  const search = useRecordSearch()
  const searchRef = useRef<HTMLInputElement>(null)

  // "/" jumps to search, like in GitHub and Gmail
  useEffect(() => {
    if (isMobile) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== '/' || (e.target as HTMLElement).closest('input, textarea, select, [contenteditable]')) return
      if (document.querySelector('[role=dialog], [role=alertdialog], [role=menu], [role=listbox]')) return
      e.preventDefault()
      searchRef.current?.focus()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isMobile])
  const { details, allocations, isLoading, hasFailed, retry, saveBudget, copyLastBudget, saveAllocation } = useMonth(month)

  useEffect(() => {
    axiosInstance.get('/v1/expenses/category').then((res) => setCategories(res.data ?? [])).catch(() => {})
  }, [dataVersion])

  const isCurrent = month.isSame(moment(), 'month')
  const money = (n: number) => `${symbol}${fmtRound(n)}`

  const expenses = useMemo(() => details?.expenseRecords ?? [], [details])
  const days = useMemo(() => spendByDay(expenses, month), [expenses, month])
  const spent = details?.totalSpend?.amount ?? 0
  const income = details?.totalIncome?.amount ?? 0
  const budget = details?.monthlyBudget?.amount ?? 0
  const pace = budgetPace({ budget, spent, spentToday: 0, bills: billsStillDue(recurring.rules), month })
  const last = details?.carryOverBudget

  const activeRules = recurring.rules.filter((r) => r.isActive).length
  const closeSheet = (open: boolean) => !open && setSheet(null)

  const monthStepper = (
    <span className="-mr-2 flex items-center">
      <button type="button" aria-label="Previous month" onClick={() => setMonth((m) => m.clone().subtract(1, 'month'))} className="flex h-10 w-9 items-center justify-center rounded-lg hover:bg-white/10">
        <ChevronLeft className="h-5 w-5" />
      </button>
      <span className="min-w-16 text-center text-sm font-semibold">{month.format('MMM YYYY')}</span>
      <button type="button" aria-label="Next month" disabled={isCurrent} onClick={() => setMonth((m) => m.clone().add(1, 'month'))} className="flex h-10 w-9 items-center justify-center rounded-lg enabled:hover:bg-white/10 disabled:opacity-35">
        <ChevronRight className="h-5 w-5" />
      </button>
    </span>
  )

  const caption = !pace.hasBudget
    ? null
    : pace.isOver
      ? `You planned ${money(budget)} for ${isCurrent ? 'this month' : month.format('MMMM')}`
      : isCurrent
        ? pace.daysLeft > 1
          ? `${money(pace.free / pace.daysLeft)} a day for ${pace.daysLeft} days${pace.heldForBills > 0 ? `, with ${money(pace.heldForBills)} kept for bills` : ''}`
          : 'Last day of the month'
        : `You stayed under ${money(budget)}`

  return (
    <div className={pageShell}>
      <PageHeader title="Expenses">
        <button type="button" onClick={() => setSheet('search')} className={`${smallButton} lg:hidden`}>
          <Search className="h-4 w-4" />Search
        </button>
        <button type="button" onClick={() => setSheet('analytics')} className={smallButton}>
          <ChartColumn className="h-4 w-4" />Trends
        </button>
      </PageHeader>

      {hasFailed ? (
        <LoadError onRetry={retry} />
      ) : isLoading || !details ? (
        <ExpenseTrackerSkeleton />
      ) : (
        <div className="space-y-6 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,3fr)] lg:items-start lg:gap-x-6 lg:gap-y-7 lg:space-y-0">
            <HeroPanel
              tone="money"
              className="lg:col-span-2"
              aside={(budget > 0 || days.some((n) => n > 0)) && <SpendCurve days={days} budget={budget} month={month} />}
              label={!pace.hasBudget ? 'Spent' : pace.isOver ? 'Over budget' : 'Left to spend'}
              value={money(pace.hasBudget ? Math.abs(pace.left) : spent)}
              caption={caption}
              corner={monthStepper}
            >
              {pace.hasBudget && (
                <div className="relative mt-4">
                  <div className="h-2.5 overflow-hidden rounded-full bg-white/20">
                    <div className="animate-grow-x h-full rounded-full bg-white" style={{ width: `${Math.min(pace.usedPct, 100)}%` }} />
                  </div>
                  {/* Today's place in the month. Fill past the line = ahead of plan */}
                  {isCurrent && !pace.isOver && (
                    <span aria-hidden className="absolute -top-1 h-4.5 w-0.5 -translate-x-1/2 rounded-full bg-white ring-2 ring-panel-money" style={{ left: `${pace.timePct}%` }} />
                  )}
                </div>
              )}
              {!pace.hasBudget && isCurrent && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {last && (
                    <button type="button" onClick={() => void copyLastBudget()} className={`${heroButton} bg-white text-panel-money hover:bg-white/90`}>
                      Use last budget, {money(last.amount)}
                    </button>
                  )}
                  <button type="button" onClick={() => setSheet('budget')} className={`${heroButton} ${last ? 'bg-white/15 hover:bg-white/25' : 'bg-white text-panel-money hover:bg-white/90'}`}>
                    {last ? 'Set another' : 'Set a monthly budget'}
                  </button>
                </div>
              )}
              <HeroStats
                items={[
                  ...(pace.hasBudget ? [{ label: 'Spent', value: money(spent) }] : []),
                  { label: 'Income', value: money(income) },
                  ...(pace.hasBudget
                    ? [{
                        label: 'Budget',
                        value: isCurrent ? (
                          <button type="button" onClick={() => setSheet('budget')} className="underline decoration-white/40 underline-offset-4">{money(budget)}</button>
                        ) : money(budget),
                      }]
                    : [{ label: 'Balance', value: `${income - spent < 0 ? '−' : ''}${money(Math.abs(income - spent))}` }]),
                ]}
              />
            </HeroPanel>

          <div className="space-y-6 lg:order-2">
            {pace.hasBudget && (
              <CategoryBudgets budget={budget} allocations={allocations} categories={categories} readOnly={!isCurrent} onSave={saveAllocation} />
            )}

            <Panel className="divide-y divide-border overflow-hidden">
              {!isCurrent && expenses.length > 0 && (
                <button type="button" onClick={() => setSheet('review')} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-grey-x100">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-grey-x100"><CalendarCheck className="h-5 w-5 text-primary" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{month.format('MMMM')} in review</span>
                    <span className="block truncate text-xs text-muted-foreground">What changed and what was left over</span>
                  </span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </button>
              )}
              <button type="button" onClick={() => setSheet('recurring')} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-grey-x100">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-grey-x100"><Repeat className="h-5 w-5 text-primary" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">Repeating</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {activeRules === 0
                      ? 'Rent and subscriptions can log themselves'
                      : `${activeRules} active, about ${money(recurring.monthlyTotal)} a month in bills`}
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </button>
            </Panel>
          </div>

          <div className="lg:order-1">
            {!isMobile && (
              <div className="mb-3 flex gap-2">
                <div className="flex-1">
                  <SearchField ref={searchRef} value={search.query} onChange={search.setQuery} shortcut="/" onKeyDown={(e) => e.key === 'Escape' && search.clear()} />
                </div>
                <Select value={search.categoryId || ANY} onValueChange={(value) => search.setCategoryId(value === ANY ? '' : value)}>
                  <SelectTrigger aria-label="Category" className={`h-12! w-44 rounded-xl border-border bg-card font-semibold ${search.categoryId ? 'capitalize' : ''}`}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ANY}>Any category</SelectItem>
                    {categories.map((c) => <SelectItem key={c._id} value={c._id} className="capitalize">{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}
            {!isMobile && search.isAsking && (
              <Panel className="overflow-hidden pb-2"><SearchResults search={search} onOpen={setEntry} /></Panel>
            )}
            {/* Kept while searching, so clearing it brings back the same open weeks */}
            <div hidden={!isMobile && search.isAsking}>
              <ExpenseRecordsList key={month.format('YYYY-MM')} month={month} expenses={expenses} incomes={details.incomeRecords ?? []} onOpen={setEntry} />
            </div>
          </div>
        </div>
      )}

      <BudgetSheet open={sheet === 'budget'} onOpenChange={closeSheet} budget={budget} spent={spent} income={income} lastBudget={last?.amount} onSave={saveBudget} />
      <RecurringManager open={sheet === 'recurring'} onOpenChange={closeSheet} actions={recurring} />
      <MonthReviewSheet open={sheet === 'review'} onOpenChange={closeSheet} month={month} />
      <SearchSheet open={sheet === 'search'} onOpenChange={closeSheet} categories={categories} onOpen={setEntry} />
      {sheet === 'analytics' && (
        <Suspense fallback={null}>
          <AnalyticsSheet open onOpenChange={closeSheet} onOpenBudget={isCurrent ? () => setSheet('budget') : undefined} />
        </Suspense>
      )}
      <RecordDetailSheet entry={entry} onClose={() => setEntry(null)} categories={categories} />
    </div>
  )
}

export default ExpenseTracker
