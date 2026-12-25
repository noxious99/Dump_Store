import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Repeat, Target } from 'lucide-react'
import PersonAvatar from '@/components/app/PersonAvatar'
import { Panel, SectionTitle } from '@/components/app/bits'
import { useCurrency } from '@/hooks/useCurrency'
import { ruleName } from '@/feature-component/expense-tracker/RecurringManager'
import HabitRow from '@/feature-component/goal-tracker/HabitRow'
import { progressLine } from '@/feature-component/goal-tracker/goalText'
import { relativeDay } from '@/utils/dates'
import { remainingOf } from '@/utils/ious'
import { fmtRound } from '@/utils/money'
import type { UpcomingItem } from '@/utils/upcoming'
import type { Goal, Task } from '@/types/goal'

interface UpNextProps {
  habits: { goal: Goal; task: Task }[]
  items: UpcomingItem[]
  onToggleHabit: (goal: Goal, task: Task) => void
  onOpenRecurring: () => void
}

const VISIBLE = 5
const rowClass = 'flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-grey-x100'

const RowBody: React.FC<{ icon: React.ReactNode; title: string; detail: string; isLate?: boolean; amount?: string }> = ({
  icon, title, detail, isLate, amount,
}) => (
  <>
    {icon}
    <span className="min-w-0 flex-1">
      <span className="block truncate text-sm font-semibold first-letter:capitalize">{title}</span>
      <span className={`block truncate text-xs ${isLate ? 'font-semibold text-warning' : 'text-muted-foreground'}`}>{detail}</span>
    </span>
    {amount && <span className="shrink-0 text-sm font-bold">{amount}</span>}
    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
  </>
)

const iconBox = 'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-grey-x100'

/** Habits to tick, bills about to land, money due and goal deadlines in one list. */
const UpNext: React.FC<UpNextProps> = ({ habits, items, onToggleHabit, onOpenRecurring }) => {
  const { symbol } = useCurrency()
  const [showAll, setShowAll] = useState(false)
  if (habits.length === 0 && items.length === 0) return null

  const due = (item: UpcomingItem, date: string) => (item.days < 0 ? `Was due ${relativeDay(date)}` : `Due ${relativeDay(date)}`)

  const rows = [
    // Anything late comes before today's habits
    ...items.filter((i) => i.days < 0),
    ...habits,
    ...items.filter((i) => i.days >= 0),
  ]

  // The button takes as much room as one row, so it has to hide at least two
  const canFold = rows.length > VISIBLE + 1

  return (
    // Beside the panel on wide screens; a full list lines up with its bottom edge
    <section className="lg:flex lg:h-full lg:flex-col">
      <SectionTitle>Up next</SectionTitle>
      <Panel className={`divide-y divide-border overflow-hidden ${rows.length >= VISIBLE ? 'lg:flex lg:flex-1 lg:flex-col' : ''}`}>
        {(showAll || !canFold ? rows : rows.slice(0, VISIBLE)).map((row) => {
          if ('task' in row) {
            return <HabitRow key={row.task._id} task={row.task} onToggle={() => onToggleHabit(row.goal, row.task)} />
          }
          if (row.kind === 'bill') {
            return (
              <button key={row.id} type="button" onClick={onOpenRecurring} className={rowClass}>
                <RowBody
                  icon={<span className={iconBox}><Repeat className="h-5 w-5 text-primary" /></span>}
                  title={ruleName(row.rule)}
                  detail={`Logs itself ${relativeDay(row.rule.nextRunDate)}`}
                  amount={`${row.rule.kind === 'income' ? '+' : ''}${symbol}${fmtRound(row.rule.amount)}`}
                />
              </button>
            )
          }
          if (row.kind === 'iou') {
            const { iou } = row
            return (
              <Link key={row.id} to={`/iou-tracker?open=${iou._id}`} className={rowClass}>
                <RowBody
                  icon={<PersonAvatar name={iou.counterpartyName} />}
                  title={iou.type === 'lent' ? `${iou.counterpartyName} owes you` : `You owe ${iou.counterpartyName}`}
                  detail={due(row, iou.expectedPaybackDate!)}
                  isLate={row.days < 0}
                  amount={`${symbol}${fmtRound(remainingOf(iou))}`}
                />
              </Link>
            )
          }
          return (
            <Link key={row.id} to={`/goals-tracker?open=${row.goal._id}`} className={rowClass}>
              <RowBody
                icon={<span className={iconBox}><Target className="h-5 w-5 text-accent" /></span>}
                title={row.goal.title}
                detail={`${due(row, row.goal.targetDate!)}, ${progressLine(row.goal, symbol)}`}
                isLate={row.days < 0}
              />
            </Link>
          )
        })}
        {canFold && (
          <button type="button" onClick={() => setShowAll((v) => !v)} className="h-11 w-full text-sm font-semibold text-primary hover:bg-grey-x100 lg:mt-auto">
            {showAll ? 'Show less' : `Show all ${rows.length}`}
          </button>
        )}
      </Panel>
    </section>
  )
}

export default UpNext
