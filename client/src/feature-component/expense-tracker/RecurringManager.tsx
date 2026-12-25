import React, { useState } from 'react'
import moment from 'moment'
import { ChevronRight } from 'lucide-react'
import AppSheet from '@/components/app/AppSheet'
import ConfirmBox from '@/components/app/ConfirmBox'
import { chip, fieldClass, quietButton } from '@/components/app/styles'
import { CategoryIcon } from '@/components/CategoryIcon'
import { Switch } from '@/components/ui/switch'
import AmountLayout from '@/feature-component/add/AmountLayout'
import { useCurrency } from '@/hooks/useCurrency'
import type { RecurringActions } from '@/hooks/useRecurring'
import { evaluateAmount } from '@/utils/amount'
import { incomeSourceOptions } from '@/utils/constant'
import { relativeDay, shortDate } from '@/utils/dates'
import { fmtAmount, fmtRound } from '@/utils/money'
import { RECURRING_FREQUENCY_LABELS, type RecurringRule } from '@/types/expenseTracker'

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MON_FIRST = [1, 2, 3, 4, 5, 6, 0]

const ruleGroup = (rule: RecurringRule): string =>
  rule.kind === 'expense'
    ? rule.categoryId?.name ?? 'Expense'
    : incomeSourceOptions.find((o) => o.value === rule.source)?.label ?? 'Income'

export const ruleName = (rule: RecurringRule): string => rule.note || ruleGroup(rule)

const schedule = (rule: RecurringRule): string => {
  if (rule.frequency === 'monthly') return `Monthly on the ${moment.localeData().ordinal(rule.anchorDay)}`
  if (rule.frequency === 'weekly') return `Every ${DAYS[rule.anchorDay]}`
  if (rule.frequency === 'daily' && rule.daysOfWeek && rule.daysOfWeek.length < 7) {
    return MON_FIRST.filter((d) => rule.daysOfWeek!.includes(d)).map((d) => DAYS[d]).join(', ')
  }
  return RECURRING_FREQUENCY_LABELS[rule.frequency]
}

const RuleEditor: React.FC<{ rule: RecurringRule; actions: RecurringActions; onDone: () => void }> = ({ rule, actions, onDone }) => {
  const [amount, setAmount] = useState(String(rule.amount))
  const [note, setNote] = useState(rule.note ?? '')
  const [anchorDay, setAnchorDay] = useState(rule.anchorDay)
  const [error, setError] = useState('')
  const [isBusy, setIsBusy] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  if (isDeleting) {
    return (
      <div className="px-5 pt-1">
        <ConfirmBox
          title="Stop repeating this?"
          body="It won't be logged again. Entries already in your records stay."
          confirmLabel="Stop repeating"
          onCancel={() => setIsDeleting(false)}
          onConfirm={async () => {
            if (await actions.deleteRule(rule)) onDone()
          }}
        />
      </div>
    )
  }

  const handleSubmit = async () => {
    const total = evaluateAmount(amount) ?? 0
    if (total <= 0) return setError('Enter an amount first')
    setIsBusy(true)
    const isSaved = await actions.editRule(rule, {
      amount: total,
      note: note.trim(),
      // Only sent when moved, since it restarts the schedule
      ...(anchorDay !== rule.anchorDay ? { anchorDay } : {}),
    })
    setIsBusy(false)
    if (isSaved) onDone()
  }

  return (
    <AmountLayout
      value={amount}
      onChange={(value) => {
        setAmount(value)
        setError('')
      }}
      amountLabel="Amount"
      submitLabel="Save changes"
      onSubmit={handleSubmit}
      isBusy={isBusy}
      error={error}
    >
      <div className="space-y-4">
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note" aria-label="Note" className={fieldClass} />
        {rule.frequency === 'weekly' && (
          <div role="group" aria-label="Day of the week" className="flex flex-wrap gap-2">
            {MON_FIRST.map((day) => (
              <button key={day} type="button" aria-pressed={anchorDay === day} onClick={() => setAnchorDay(day)} className={chip(anchorDay === day)}>
                {DAYS[day]}
              </button>
            ))}
          </div>
        )}
        {rule.frequency === 'monthly' && (
          <div>
            <p className="mb-1.5 text-xs font-semibold text-muted-foreground">Day of the month</p>
            <div role="group" aria-label="Day of the month" className="grid grid-cols-8 gap-1.5">
              {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
                <button
                  key={day}
                  type="button"
                  aria-pressed={anchorDay === day}
                  onClick={() => setAnchorDay(day)}
                  className={`h-9 rounded-lg text-sm font-semibold ${
                    anchorDay === day ? 'bg-primary text-primary-foreground' : 'bg-grey-x100 hover:bg-grey-x200'
                  }`}
                >
                  {day}
                </button>
              ))}
            </div>
            {anchorDay > 28 && <p className="mt-1.5 text-xs text-muted-foreground">Shorter months use their last day.</p>}
          </div>
        )}
        <button type="button" onClick={() => setIsDeleting(true)} className={`${quietButton} w-full`}>
          Stop repeating
        </button>
      </div>
    </AmountLayout>
  )
}

interface RecurringManagerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  actions: RecurringActions
}

/** Every repeating bill and income: pause, change the amount or day, or stop it. */
const RecurringManager: React.FC<RecurringManagerProps> = ({ open, onOpenChange, actions }) => {
  const { symbol } = useCurrency()
  const [editId, setEditId] = useState<string | null>(null)
  const editing = actions.rules.find((r) => r._id === editId)

  const close = (isOpen: boolean) => {
    onOpenChange(isOpen)
    if (!isOpen) setEditId(null)
  }

  if (editing) {
    return (
      <AppSheet open={open} onOpenChange={close} title={ruleName(editing)} bare>
        <RuleEditor key={editing._id} rule={editing} actions={actions} onDone={() => setEditId(null)} />
      </AppSheet>
    )
  }

  return (
    <AppSheet open={open} onOpenChange={close} title="Repeating">
      <p className="mb-3 text-sm text-muted-foreground">
        {actions.monthlyTotal > 0
          ? `About ${symbol}${fmtRound(actions.monthlyTotal)} a month in bills. Each one logs itself on its day.`
          : 'Each one logs itself on its day.'}
      </p>
      {actions.rules.length === 0 ? (
        <p className="rounded-xl bg-grey-x100 px-4 py-5 text-sm text-muted-foreground">
          Nothing repeats yet. When you add rent, a subscription or your salary, tap Repeat and it will log itself from then on.
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {actions.rules.map((rule) => (
            <li key={rule._id} className="flex items-center gap-3">
              <button type="button" onClick={() => setEditId(rule._id)} className={`flex min-w-0 flex-1 items-center gap-3 py-3 text-left ${rule.isActive ? '' : 'opacity-55'}`}>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-grey-x100">
                  <CategoryIcon
                    name={rule.kind === 'expense' ? rule.categoryId?.name : rule.source}
                    fallback={rule.kind === 'expense' ? 'miscellaneous' : 'salary'}
                    size={20}
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="truncate font-semibold capitalize">{ruleName(rule)}</span>
                    <span className={`shrink-0 font-bold ${rule.kind === 'income' ? 'text-success' : ''}`}>
                      {rule.kind === 'income' && '+'}{symbol}{fmtAmount(rule.amount)}
                    </span>
                  </span>
                  <span className="flex items-center gap-0.5 text-xs text-muted-foreground">
                    {schedule(rule)}
                    {rule.isActive ? `, next ${relativeDay(rule.nextRunDate)} (${shortDate(rule.nextRunDate)})` : ', paused'}
                    <ChevronRight className="h-3 w-3" />
                  </span>
                </span>
              </button>
              <Switch checked={rule.isActive} onCheckedChange={() => void actions.toggleRule(rule)} aria-label={`${ruleName(rule)} repeats`} />
            </li>
          ))}
        </ul>
      )}
    </AppSheet>
  )
}

export default RecurringManager
