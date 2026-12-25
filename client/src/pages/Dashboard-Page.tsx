import React, { useMemo, useState } from 'react'
import { useSelector } from 'react-redux'
import moment from 'moment'
import { Sparkles } from 'lucide-react'
import LoadError from '@/components/app/LoadError'
import { smallButton } from '@/components/app/styles'
import ActivityList from '@/feature-component/dashboard/ActivityList'
import DailyPulse from '@/feature-component/dashboard/DailyPulse'
import ExpenseSummaryCard from '@/feature-component/dashboard/ExpenseSummaryCard'
import FeatureCarousel from '@/feature-component/dashboard/FeatureCarousel'
import GoalsSummaryCard from '@/feature-component/dashboard/GoalsSummaryCard'
import IouSummaryCard from '@/feature-component/dashboard/IouSummaryCard'
import SmartInsights from '@/feature-component/dashboard/SmartInsights'
import UpNext from '@/feature-component/dashboard/UpNext'
import BudgetSheet from '@/feature-component/expense-tracker/BudgetSheet'
import RecurringManager from '@/feature-component/expense-tracker/RecurringManager'
import { selectUser } from '@/feature-component/auth/userSlice'
import { useGoals } from '@/hooks/useGoals'
import { useIous } from '@/hooks/useIous'
import { useIsMobile } from '@/hooks/useIsMobile'
import { useMonth } from '@/hooks/useMonth'
import { useRecurring } from '@/hooks/useRecurring'
import { buildActivityFeed } from '@/utils/activityFeed'
import { budgetPace, spendByDay } from '@/utils/budget'
import { todayKey } from '@/utils/dates'
import { isDoneOn, isForToday } from '@/utils/habits'
import { balancesByPerson, totalsOf } from '@/utils/ious'
import { upcomingItems } from '@/utils/upcoming'
import { getGreeting } from '@/utils/utils-functions'

const Dashboard: React.FC = () => {
  const user = useSelector(selectUser)
  // Below lg the three cards swipe; desktop stacks them. Branching here mounts
  // each card once, which hiding with CSS wouldn't.
  const isMobile = useIsMobile()
  const [month] = useState(() => moment().startOf('month'))
  const [sheet, setSheet] = useState<'budget' | 'recurring' | null>(null)

  const money = useMonth(month)
  const { goals, isLoading: goalsLoading, toggleHabit } = useGoals()
  const { ious, isLoading: iousLoading } = useIous()
  const recurring = useRecurring()

  const { details } = money
  const expenses = useMemo(() => details?.expenseRecords ?? [], [details])
  const incomes = useMemo(() => details?.incomeRecords ?? [], [details])
  const spent = details?.totalSpend?.amount ?? 0
  const income = details?.totalIncome?.amount ?? 0
  const budget = details?.monthlyBudget?.amount ?? 0

  const days = useMemo(() => spendByDay(expenses, month), [expenses, month])
  const pace = budgetPace(budget, spent, days[moment().date() - 1] ?? 0, month)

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

  const upNext = (
    <UpNext habits={habits} items={upcoming} onToggleHabit={(goal, task) => void toggleHabit(goal, task)} onOpenRecurring={() => setSheet('recurring')} />
  )

  return (
    <div className="mx-auto max-w-6xl space-y-4 px-4 pb-10 pt-1 lg:space-y-6 lg:px-8 lg:pt-4">
      <header className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          {/* Stacked, so a long name still fits beside the button on small phones */}
          <h1 className="text-2xl font-extrabold tracking-tight lg:text-[1.75rem]">
            {firstName && <span className="block text-sm font-medium tracking-normal text-muted-foreground">{getGreeting()}</span>}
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

      <div className="space-y-6 lg:grid lg:grid-cols-[3fr_2fr] lg:items-start lg:gap-8 lg:space-y-0">
        <div className="space-y-6">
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
              isLoading={money.isLoading}
            />
          )}
          {isMobile && upNext}
          {isMobile ? (
            <FeatureCarousel
              slides={[
                { key: 'expenses', label: 'Expenses', attention: pace.isOver, node: expenseCard },
                { key: 'goals', label: 'Goals', attention: goals.some((g) => g.progress.pace === 'overdue'), node: goalsCard },
                { key: 'iou', label: 'IOUs', attention: totals.overdue > 0, node: iouCard },
              ]}
            />
          ) : (
            <div className="space-y-4">
              {expenseCard}
              {goalsCard}
              {iouCard}
            </div>
          )}
        </div>

        <div className="space-y-6">
          {!isMobile && upNext}
          <SmartInsights />
          <ActivityList items={activity} isLoading={money.isLoading} />
        </div>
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
      <RecurringManager open={sheet === 'recurring'} onOpenChange={closeSheet} actions={recurring} />
    </div>
  )
}

export default Dashboard
