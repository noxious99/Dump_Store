import React, { useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import moment from 'moment'
import { CalendarCheck, ChevronRight, Sparkles } from 'lucide-react'
import LoadError from '@/components/app/LoadError'
import { Panel } from '@/components/app/bits'
import { pageShell, smallButton } from '@/components/app/styles'
import AffordSheet from '@/feature-component/dashboard/AffordSheet'
import ActivityList from '@/feature-component/dashboard/ActivityList'
import DailyPulse from '@/feature-component/dashboard/DailyPulse'
import ExpenseSummaryCard from '@/feature-component/dashboard/ExpenseSummaryCard'
import FeatureCarousel from '@/feature-component/dashboard/FeatureCarousel'
import GettingStarted from '@/feature-component/dashboard/GettingStarted'
import GoalsSummaryCard from '@/feature-component/dashboard/GoalsSummaryCard'
import IouSummaryCard from '@/feature-component/dashboard/IouSummaryCard'
import SmartInsights from '@/feature-component/dashboard/SmartInsights'
import UpNext from '@/feature-component/dashboard/UpNext'
import BudgetSheet from '@/feature-component/expense-tracker/BudgetSheet'
import MonthReviewSheet from '@/feature-component/expense-tracker/MonthReviewSheet'
import RecurringManager from '@/feature-component/expense-tracker/RecurringManager'
import { selectUser } from '@/feature-component/auth/userSlice'
import { useGoals } from '@/hooks/useGoals'
import { useIous } from '@/hooks/useIous'
import { useIsMobile } from '@/hooks/useIsMobile'
import { useLastMonthSpent } from '@/hooks/useLastMonthSpent'
import { useMonth } from '@/hooks/useMonth'
import { useRecurring } from '@/hooks/useRecurring'
import { openAdd } from '@/store/uiSlice'
import type { AppDispatch } from '@/store/store'
import { buildActivityFeed } from '@/utils/activityFeed'
import { billsStillDue, budgetPace, spendByDay } from '@/utils/budget'
import { todayKey } from '@/utils/dates'
import { isDoneOn, isForToday } from '@/utils/habits'
import { balancesByPerson, totalsOf } from '@/utils/ious'
import { upcomingItems } from '@/utils/upcoming'
import { getGreeting } from '@/utils/utils-functions'

/** The first days of a month are when last month is worth a look. */
const REVIEW_DAYS = 7

const Dashboard: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>()
  const user = useSelector(selectUser)
  // Below lg the three cards swipe; desktop stacks them. Branching here mounts
  // each card once, which hiding with CSS wouldn't.
  const isMobile = useIsMobile()
  const [month] = useState(() => moment().startOf('month'))
  const [sheet, setSheet] = useState<'budget' | 'recurring' | 'afford' | 'review' | null>(null)

  const money = useMonth(month)
  const { goals, isLoading: goalsLoading, toggleHabit } = useGoals()
  const { ious, isLoading: iousLoading } = useIous()
  const recurring = useRecurring()

  const lastMonthSpent = useLastMonthSpent(month, !money.isLoading)

  const { details } = money
  const expenses = useMemo(() => details?.expenseRecords ?? [], [details])
  const incomes = useMemo(() => details?.incomeRecords ?? [], [details])
  const spent = details?.totalSpend?.amount ?? 0
  const income = details?.totalIncome?.amount ?? 0
  const budget = details?.monthlyBudget?.amount ?? 0

  const days = useMemo(() => spendByDay(expenses, month), [expenses, month])
  const pace = budgetPace({
    budget,
    spent,
    spentToday: days[moment().date() - 1] ?? 0,
    bills: billsStillDue(recurring.rules),
    month,
  })

  const habits = goals
    .filter((g) => !g.isCompleted)
    .flatMap((goal) => goal.tasks.filter(isForToday).map((task) => ({ goal, task })))
  const habitsDone = habits.filter(({ task }) => isDoneOn(task, todayKey())).length
  const totals = totalsOf(ious)
  const people = useMemo(() => balancesByPerson(ious), [ious])
  const upcoming = useMemo(() => upcomingItems(recurring.rules, ious, goals), [recurring.rules, ious, goals])
  const activity = useMemo(() => buildActivityFeed({ expenses, incomes, ious, goals, limit: 6 }), [expenses, incomes, ious, goals])

  const closeSheet = (open: boolean) => !open && setSheet(null)
  const firstName = (user.name || user.username || '').split(' ')[0]

  const expenseCard = (
    <ExpenseSummaryCard
      spent={spent}
      income={income}
      budget={budget}
      pace={pace}
      topCategories={details?.topCategory ?? []}
      autoLogged={expenses.filter((r) => r.recurringRuleId).length}
      onOpenRecurring={() => setSheet('recurring')}
      isLoading={money.isLoading}
    />
  )
  const goalsCard = <GoalsSummaryCard goals={goals} isLoading={goalsLoading} />
  const iouCard = <IouSummaryCard totals={totals} people={people} isLoading={iousLoading} />

  const lastMonth = month.clone().subtract(1, 'month')
  // Without spending there's nothing to look back on
  const lastMonthReview = moment().date() <= REVIEW_DAYS && (lastMonthSpent ?? 0) > 0 && (
    <Panel className="overflow-hidden">
      <button type="button" onClick={() => setSheet('review')} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-grey-x100">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-grey-x100"><CalendarCheck className="h-5 w-5 text-primary" /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">{lastMonth.format('MMMM')} in review</span>
          <span className="block truncate text-xs text-muted-foreground">See how the month went</span>
        </span>
        <ChevronRight className="h-4 w-4 text-muted-foreground" />
      </button>
    </Panel>
  )

  const startSteps = [
    { title: 'Set a monthly budget', why: 'Shows what you can spend each day', isDone: pace.hasBudget, onStart: () => setSheet('budget') },
    { title: 'Add your first expense', why: 'Or type it, like "lunch 250"', isDone: expenses.length > 0, onStart: () => dispatch(openAdd('expense')) },
    { title: 'Start a goal', why: 'Something to save for, finish or do every day', isDone: goals.length > 0, onStart: () => dispatch(openAdd('goal')) },
  ]
  const isNew = !money.isLoading && !money.hasFailed && !goalsLoading && !details?.carryOverBudget && lastMonthSpent === 0

  const hasUpNext = habits.length > 0 || upcoming.length > 0

  return (
    <div className={pageShell}>
      <header className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          {/* Stacked, so a long name still fits beside the button on small phones */}
          <h1 className="text-2xl font-extrabold tracking-tight lg:text-[2rem] lg:tracking-[-0.03em]">
            {firstName && <span className="block text-sm font-medium tracking-normal text-muted-foreground lg:text-base">{getGreeting()}</span>}
            <span className="block truncate capitalize">{firstName || getGreeting()}</span>
          </h1>
        </div>
        {/* Insights sit at the end of the phone layout; this gets there fast */}
        <button
          type="button"
          onClick={() => document.getElementById('smart-insights')?.scrollIntoView({ behavior: 'smooth' })}
          className={`${smallButton} shrink-0 lg:hidden`}
        >
          <Sparkles className="h-4 w-4 text-primary" />Insights
        </button>
      </header>

      {/* Phones read top to bottom in this order. Wide screens get rows: today and
          what's next, the three trackers side by side, then the reading matter */}
      <div className="space-y-6 lg:grid lg:grid-cols-6 lg:gap-5 lg:space-y-0">
        <div className={hasUpNext ? 'lg:col-span-4' : 'lg:col-span-6'}>
          {money.hasFailed ? (
            <LoadError onRetry={money.retry} />
          ) : (
            <DailyPulse
              pace={pace}
              days={days}
              habitsDone={habitsDone}
              habitsTotal={habits.length}
              iouNet={totals.net}
              carryOver={details?.carryOverBudget}
              onCopyBudget={() => void money.copyLastBudget()}
              onSetBudget={() => setSheet('budget')}
              onCheckPrice={() => setSheet('afford')}
              onOpenBills={() => setSheet('recurring')}
              isLoading={money.isLoading}
            />
          )}
        </div>
        {(lastMonthReview || isNew) && (
          <div className="space-y-6 lg:order-1 lg:col-span-6">
            {lastMonthReview}
            {isNew && <GettingStarted userId={user.id} steps={startSteps} />}
          </div>
        )}
        {hasUpNext && (
          <div className="lg:col-span-2">
            <UpNext habits={habits} items={upcoming} onToggleHabit={(goal, task) => void toggleHabit(goal, task)} onOpenRecurring={() => setSheet('recurring')} />
          </div>
        )}
        {isMobile ? (
          <FeatureCarousel
            slides={[
              { key: 'expenses', label: 'Expenses', attention: pace.isOver, node: expenseCard },
              { key: 'goals', label: 'Goals', attention: goals.some((g) => g.progress.pace === 'overdue'), node: goalsCard },
              { key: 'iou', label: 'IOUs', attention: totals.overdue > 0, node: iouCard },
            ]}
          />
        ) : (
          [expenseCard, goalsCard, iouCard].map((card, i) => <div key={i} className="order-2 col-span-2">{card}</div>)
        )}
        <div className="lg:order-3 lg:col-span-3 lg:pt-3"><SmartInsights /></div>
        <div className="lg:order-3 lg:col-span-3 lg:pt-3"><ActivityList items={activity} isLoading={money.isLoading} /></div>
      </div>

      <BudgetSheet
        open={sheet === 'budget'}
        onOpenChange={closeSheet}
        budget={budget}
        spent={spent}
        income={income}
        lastBudget={details?.carryOverBudget?.amount}
        onSave={money.saveBudget}
      />
      <AffordSheet open={sheet === 'afford'} onOpenChange={closeSheet} pace={pace} goals={goals} />
      <MonthReviewSheet open={sheet === 'review'} onOpenChange={closeSheet} month={lastMonth} />
      <RecurringManager open={sheet === 'recurring'} onOpenChange={closeSheet} actions={recurring} />
    </div>
  )
}

export default Dashboard
