import React, { useState } from 'react'
import { Check as CheckIcon, Pencil, Plus, RotateCcw, Trash2, X } from 'lucide-react'
import AppSheet from '@/components/app/AppSheet'
import Check from '@/components/app/Check'
import ConfirmBox from '@/components/app/ConfirmBox'
import { Bar } from '@/components/app/bits'
import { chip, fieldClass, primaryButton, quietButton, textButton } from '@/components/app/styles'
import { useCurrency } from '@/hooks/useCurrency'
import type { GoalActions } from '@/hooks/useGoals'
import { shortDate, todayKey } from '@/utils/dates'
import { fmtAmount } from '@/utils/money'
import type { Goal, TaskType } from '@/types/goal'
import HabitRow from './HabitRow'
import WeekStrip from './WeekStrip'
import { dueLine, forecastLine, paceClass, paceLabel, progressLine } from './goalText'

interface GoalDetailSheetProps {
  goal: Goal | null
  onClose: () => void
  onAddMoney: () => void
  onEdit: () => void
  actions: GoalActions
}

const FREQUENCIES: { value: TaskType; label: string }[] = [
  { value: 'Daily', label: 'Every day' },
  { value: 'Weekly', label: 'Weekly' },
  { value: 'Monthly', label: 'Monthly' },
]

const RECENT = 4

const removeButton = 'flex h-11 w-9 shrink-0 items-center justify-center text-muted-foreground hover:text-error'

/** One-line input that adds to a list and stays ready for the next one. */
const QuickAddLine: React.FC<{ placeholder: string; onAdd: (title: string) => Promise<boolean>; children?: React.ReactNode; onCancel?: () => void }> = ({
  placeholder, onAdd, children, onCancel,
}) => {
  const [title, setTitle] = useState('')
  const [isBusy, setIsBusy] = useState(false)
  return (
    <form
      className="space-y-2.5"
      onSubmit={async (e) => {
        e.preventDefault()
        if (!title.trim() || isBusy) return
        setIsBusy(true)
        if (await onAdd(title.trim())) setTitle('')
        setIsBusy(false)
      }}
    >
      <div className="flex gap-2">
        <input
          autoFocus
          value={title}
          maxLength={120}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Escape' || !onCancel) return
            e.stopPropagation()
            onCancel()
          }}
          placeholder={placeholder}
          aria-label={placeholder}
          className={fieldClass}
        />
        <button type="submit" disabled={isBusy || !title.trim()} className={primaryButton}>Add</button>
      </div>
      {children}
    </form>
  )
}

const Block: React.FC<{ title: string; action?: React.ReactNode; children: React.ReactNode }> = ({ title, action, children }) => (
  <section className="mt-6">
    <div className="mb-2 flex items-center justify-between">
      <h3 className="text-sm font-bold">{title}</h3>
      {action}
    </div>
    {children}
  </section>
)

const GoalDetailBody: React.FC<GoalDetailSheetProps & { goal: Goal }> = ({ goal, onClose, onAddMoney, onEdit, actions }) => {
  const { symbol } = useCurrency()
  const [adding, setAdding] = useState<'step' | 'habit' | null>(null)
  const [frequency, setFrequency] = useState<TaskType>('Daily')
  const [showAll, setShowAll] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const pace = paceLabel(goal)
  const forecast = forecastLine(goal)
  const isSaving = goal.kind === 'save'
  const entries = showAll ? goal.contributions : goal.contributions.slice(0, RECENT)

  if (isDeleting) {
    return (
      <div className="px-5 pt-1">
        <ConfirmBox
          title="Delete this goal?"
          body={`${goal.title} and its ${isSaving ? 'saved entries' : 'steps and habits'} will be removed for good.`}
          confirmLabel="Delete goal"
          onCancel={() => setIsDeleting(false)}
          onConfirm={async () => {
            if (await actions.deleteGoal(goal)) onClose()
          }}
        />
      </div>
    )
  }

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-2">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm font-semibold">{progressLine(goal, symbol)}</p>
          {pace && <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${paceClass[pace.tone]}`}>{pace.text}</span>}
        </div>
        {goal.progress.basis !== 'none' && <Bar pct={goal.progress.pct} color="var(--accent)" className="mt-2 h-2.5" />}
        <p className="mt-2 text-sm text-muted-foreground">{dueLine(goal, symbol)}</p>
        {goal.targetDate && forecast && <p className="mt-1 text-sm text-muted-foreground">{forecast}</p>}

        {isSaving && (
          <Block title="Money in and out">
            {entries.length === 0 ? (
              <p className="rounded-xl bg-grey-x100 px-4 py-4 text-sm text-muted-foreground">
                Nothing saved yet. Add what you've put aside, even a small amount.
              </p>
            ) : (
              <ul className="divide-y divide-border rounded-xl border border-border pl-4">
                {entries.map((entry) => (
                  <li key={entry._id} className="flex items-center gap-2 text-sm">
                    <span className="min-w-0 flex-1 truncate py-3">
                      {entry.note || (entry.amount > 0 ? 'Added' : 'Taken out')}
                      <span className="block text-xs text-muted-foreground">{shortDate(entry.date)}</span>
                    </span>
                    <span className="font-bold">
                      {entry.amount > 0 ? '+' : '−'}{symbol}{fmtAmount(Math.abs(entry.amount))}
                    </span>
                    <button
                      type="button"
                      aria-label={`Remove ${symbol}${fmtAmount(Math.abs(entry.amount))}`}
                      onClick={() => void actions.removeContribution(goal._id, entry._id)}
                      className={removeButton}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {goal.contributions.length > RECENT && !showAll && (
              <button type="button" onClick={() => setShowAll(true)} className={`${textButton} mt-2`}>
                Show all {goal.contributions.length}
              </button>
            )}
          </Block>
        )}

        {!isSaving && (
          <Block
            title="Steps"
            action={
              adding !== 'step' && (
                <button type="button" onClick={() => setAdding('step')} className={textButton}>
                  <Plus className="h-4 w-4" />Add step
                </button>
              )
            }
          >
            {goal.steps.length > 0 && (
              <ul className="mb-2.5 divide-y divide-border rounded-xl border border-border">
                {goal.steps.map((step) => (
                  <li key={step._id} className="flex items-center pl-1.5 pr-1">
                    <Check checked={step.isCompleted} onChange={() => void actions.toggleStep(goal, step._id)} label={step.title} />
                    <span className={`min-w-0 flex-1 py-3 text-sm ${step.isCompleted ? 'text-muted-foreground line-through' : ''}`}>
                      {step.title}
                    </span>
                    <button type="button" aria-label={`Remove ${step.title}`} onClick={() => void actions.removeStep(goal, step._id)} className={removeButton}>
                      <X className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {adding === 'step' ? (
              <QuickAddLine placeholder="What's the next step?" onAdd={(title) => actions.addStep(goal, title)} onCancel={() => setAdding(null)} />
            ) : goal.steps.length === 0 && (
              <p className="rounded-xl bg-grey-x100 px-4 py-4 text-sm text-muted-foreground">
                Break it into things you can tick off once. Progress is counted from these.
              </p>
            )}
          </Block>
        )}

        <Block
          title="Habits"
          action={
            adding !== 'habit' && !goal.isCompleted && (
              <button type="button" onClick={() => setAdding('habit')} className={textButton}>
                <Plus className="h-4 w-4" />Add habit
              </button>
            )
          }
        >
          {goal.tasks.length > 0 && (
            <ul className="mb-2.5 divide-y divide-border rounded-xl border border-border">
              {goal.tasks.map((task) => (
                <li key={task._id}>
                  <HabitRow task={task} onToggle={() => void actions.toggleHabit(goal, task, todayKey())}>
                    <button type="button" aria-label={`Remove ${task.title}`} onClick={() => void actions.removeHabit(goal, task._id)} className={`${removeButton} -mr-3`}>
                      <X className="h-4 w-4" />
                    </button>
                  </HabitRow>
                  {task.type === 'Daily' && (
                    <div className="px-3 pb-2.5">
                      <WeekStrip task={task} onToggle={(day) => void actions.toggleHabit(goal, task, day)} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
          {adding === 'habit' ? (
            <QuickAddLine
              placeholder="What will you keep doing?"
              onAdd={async (title) => {
                // No end date: it repeats until the goal is done
                const isAdded = await actions.addHabit(goal, { title, type: frequency, startDate: todayKey() })
                if (isAdded) setAdding(null)
                return isAdded
              }}
              onCancel={() => setAdding(null)}
            >
              <div role="group" aria-label="How often" className="flex gap-2">
                {FREQUENCIES.map((f) => (
                  <button key={f.value} type="button" aria-pressed={frequency === f.value} onClick={() => setFrequency(f.value)} className={chip(frequency === f.value)}>
                    {f.label}
                  </button>
                ))}
              </div>
            </QuickAddLine>
          ) : goal.tasks.length === 0 && (
            <p className="rounded-xl bg-grey-x100 px-4 py-4 text-sm text-muted-foreground">
              Something small to repeat. It shows up on Home each day it's due.
            </p>
          )}
        </Block>

        <div className="mt-6 flex gap-2 border-t border-border pt-4">
          <button type="button" onClick={onEdit} className={`${quietButton} flex-1 px-3`}>
            <Pencil className="h-4 w-4" />Edit
          </button>
          <button type="button" onClick={() => setIsDeleting(true)} className={`${quietButton} flex-1 px-3`}>
            <Trash2 className="h-4 w-4" />Delete
          </button>
        </div>
      </div>

      {/* Savings goals finish on their own when the money is there */}
      <div className="shrink-0 px-5 pt-3">
        {isSaving ? (
          <button type="button" onClick={onAddMoney} className={`${primaryButton} w-full`}>
            <Plus className="h-4 w-4" strokeWidth={2.6} />
            {goal.isCompleted ? 'Add or take out money' : 'Add money'}
          </button>
        ) : goal.isCompleted ? (
          <button type="button" onClick={() => void actions.setCompleted(goal, false)} className={`${quietButton} w-full`}>
            <RotateCcw className="h-4 w-4" />
            Reopen goal
          </button>
        ) : (
          <button
            type="button"
            onClick={async () => {
              if (await actions.setCompleted(goal, true)) onClose()
            }}
            className={`${primaryButton} w-full`}
          >
            <CheckIcon className="h-4 w-4" strokeWidth={3} />
            Mark goal done
          </button>
        )}
      </div>
    </>
  )
}

const GoalDetailSheet: React.FC<GoalDetailSheetProps> = (props) => (
  <AppSheet open={Boolean(props.goal)} onOpenChange={(open) => !open && props.onClose()} title={props.goal?.title ?? ''} bare>
    {props.goal && <GoalDetailBody key={props.goal._id} {...props} goal={props.goal} />}
  </AppSheet>
)

export default GoalDetailSheet
