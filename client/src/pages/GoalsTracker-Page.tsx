import React, { useState } from 'react'
import { useDispatch } from 'react-redux'
import { useSearchParams } from 'react-router-dom'
import { ChevronDown, Plus, Target } from 'lucide-react'
import HeroPanel, { HeroStats } from '@/components/app/HeroPanel'
import LoadError from '@/components/app/LoadError'
import { EmptyState, PageHeader, Panel, SectionTitle } from '@/components/app/bits'
import { pageShell, primaryButton } from '@/components/app/styles'
import AddMoneySheet from '@/feature-component/goal-tracker/AddMoneySheet'
import GoalCard from '@/feature-component/goal-tracker/GoalCard'
import GoalDetailSheet from '@/feature-component/goal-tracker/GoalDetailSheet'
import GoalFormSheet from '@/feature-component/goal-tracker/GoalFormSheet'
import GoalJars from '@/feature-component/goal-tracker/GoalJars'
import GoalsSkeleton from '@/feature-component/goal-tracker/GoalsSkeleton'
import HabitRow from '@/feature-component/goal-tracker/HabitRow'
import WeekStrip from '@/feature-component/goal-tracker/WeekStrip'
import { useCurrency } from '@/hooks/useCurrency'
import { useGoals } from '@/hooks/useGoals'
import { openAdd } from '@/store/uiSlice'
import type { AppDispatch } from '@/store/store'
import { habitStreak, isDoneOn, isForToday } from '@/utils/habits'
import { todayKey } from '@/utils/dates'
import { fmtRound } from '@/utils/money'

const PACE_ORDER = { overdue: 0, behind: 1, 'on-track': 2, none: 3, done: 4 }

const GoalsTracker: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>()
  const { symbol } = useCurrency()
  const actions = useGoals()
  const { goals, isLoading, hasFailed, refetch } = actions

  // Home links straight to one goal with ?open=
  const [searchParams, setSearchParams] = useSearchParams()
  const [openId, setOpenId] = useState(() => searchParams.get('open'))
  const [moneyId, setMoneyId] = useState<string | null>(null)
  const [editId, setEditId] = useState<string | null>(null)
  const [showDone, setShowDone] = useState(false)
  // Read from the list, so an open sheet always shows the latest state
  const find = (id: string | null) => goals.find((g) => g._id === id) ?? null
  const editing = find(editId)

  const active = goals
    .filter((g) => !g.isCompleted)
    .sort((a, b) => PACE_ORDER[a.progress.pace] - PACE_ORDER[b.progress.pace])
  const done = goals.filter((g) => g.isCompleted)

  const savings = active.filter((g) => g.kind === 'save')
  const saved = savings.reduce((sum, g) => sum + g.progress.saved, 0)
  const target = savings.reduce((sum, g) => sum + (g.targetAmount ?? 0), 0)

  const habits = active.flatMap((goal) => goal.tasks.map((task) => ({ goal, task })))
  const today = habits.filter(({ task }) => isForToday(task))
  const doneToday = today.filter(({ task }) => isDoneOn(task, todayKey())).length
  const bestStreak = Math.max(0, ...habits.map(({ task }) => habitStreak(task)))

  const stats = [
    { label: 'In progress', value: active.length },
    ...(habits.length ? [{ label: 'Habits today', value: `${doneToday} of ${today.length}` }] : []),
    ...(bestStreak >= 2 ? [{ label: 'Best streak', value: bestStreak }] : done.length ? [{ label: 'Finished', value: done.length }] : []),
  ]

  const jars = active.length > 0 && <GoalJars goals={active} onOpen={setOpenId} />
  const goalGrid = `grid gap-3 sm:grid-cols-2 lg:gap-4 ${habits.length > 0 ? '' : 'lg:grid-cols-3'}`

  const create = () => dispatch(openAdd('goal'))
  const closeGoal = () => {
    setOpenId(null)
    if (searchParams.has('open')) setSearchParams({}, { replace: true })
  }

  return (
    <div className={pageShell}>
      <PageHeader title="Goals" />

      {isLoading ? (
        <GoalsSkeleton />
      ) : hasFailed && goals.length === 0 ? (
        <LoadError onRetry={() => void refetch()} />
      ) : goals.length === 0 ? (
        <EmptyState
          icon={<Target className="h-6 w-6 text-accent" />}
          title="Set your first goal"
          body="Save toward something, or work through steps and habits. Tracero shows if you're on pace."
          action={<button type="button" onClick={create} className={primaryButton}><Plus className="h-4 w-4" />New goal</button>}
        />
      ) : (
        <div className="space-y-6 lg:grid lg:grid-cols-3 lg:items-start lg:gap-x-6 lg:gap-y-7 lg:space-y-0">
          <div className="lg:col-span-3">
            {savings.length > 0 ? (
              <HeroPanel
                tone="goals"
                aside={jars}
                label="Saved so far"
                value={`${symbol}${fmtRound(saved)}`}
                caption={`${symbol}${fmtRound(Math.max(target - saved, 0))} to go across ${savings.length} ${savings.length === 1 ? 'goal' : 'goals'}`}
              >
                <HeroStats items={stats} />
              </HeroPanel>
            ) : (
              <HeroPanel
                tone="goals"
                aside={jars}
                label={today.length ? 'Habits kept today' : 'Goals in progress'}
                value={today.length ? `${doneToday} of ${today.length}` : active.length}
              >
                <HeroStats items={stats.filter((s) => s.label !== (today.length ? 'Habits today' : 'In progress'))} />
              </HeroPanel>
            )}

          </div>
            {habits.length > 0 && (
              <section>
                <SectionTitle>Habits</SectionTitle>
                <Panel className="divide-y divide-border">
                  {habits.map(({ goal, task }) => (
                    <div key={task._id}>
                      <HabitRow task={task} goalTitle={goal.title} onToggle={() => void actions.toggleHabit(goal, task)} />
                      {task.type === 'Daily' && <div className="px-4 pb-3.5"><WeekStrip task={task} /></div>}
                    </div>
                  ))}
                </Panel>
              </section>
            )}

          <div className={`space-y-6 ${habits.length > 0 ? 'lg:col-span-2' : 'lg:col-span-3'}`}>
            {active.length > 0 && (
              <section>
                <SectionTitle count={active.length}>In progress</SectionTitle>
                <div className={goalGrid}>
                  {active.map((goal) => (
                    <GoalCard
                      key={goal._id}
                      goal={goal}
                      onOpen={() => setOpenId(goal._id)}
                      onAddMoney={() => setMoneyId(goal._id)}
                      onToggleStep={(stepId) => void actions.toggleStep(goal, stepId)}
                    />
                  ))}
                </div>
              </section>
            )}

            {done.length > 0 && (
              <section>
                <button
                  type="button"
                  aria-expanded={showDone}
                  onClick={() => setShowDone((v) => !v)}
                  className="mb-2.5 flex min-h-9 w-full items-center justify-between text-left"
                >
                  <span className="text-base font-bold">
                    Finished<span className="ml-1.5 font-semibold text-muted-foreground">{done.length}</span>
                  </span>
                  <ChevronDown className={`h-5 w-5 text-muted-foreground transition-transform ${showDone ? 'rotate-180' : ''}`} />
                </button>
                {showDone && (
                  <div className={goalGrid}>
                    {done.map((goal) => (
                      <GoalCard key={goal._id} goal={goal} onOpen={() => setOpenId(goal._id)} onAddMoney={() => {}} onToggleStep={() => {}} />
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>
        </div>
      )}

      <GoalDetailSheet
        goal={find(openId)}
        actions={actions}
        onClose={closeGoal}
        onAddMoney={() => {
          setMoneyId(openId)
          closeGoal()
        }}
        onEdit={() => {
          setEditId(openId)
          closeGoal()
        }}
      />
      <AddMoneySheet goal={find(moneyId)} onClose={() => setMoneyId(null)} onSave={actions.addMoney} />
      <GoalFormSheet
        open={Boolean(editing)}
        onOpenChange={(open) => !open && setEditId(null)}
        goal={editing}
        onSubmit={async (payload) => {
          if (!editing) return
          await actions.updateGoal(editing, payload)
          setEditId(null)
        }}
      />
    </div>
  )
}

export default GoalsTracker
