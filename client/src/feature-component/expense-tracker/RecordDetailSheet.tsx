import React, { useState } from 'react'
import moment from 'moment'
import { Copy, Pencil, Repeat, Trash2 } from 'lucide-react'
import AppSheet from '@/components/app/AppSheet'
import ConfirmBox from '@/components/app/ConfirmBox'
import { chip, fieldClass, quietButton } from '@/components/app/styles'
import { CategoryIcon } from '@/components/CategoryIcon'
import AmountLayout from '@/feature-component/add/AmountLayout'
import DateField, { pastPresets } from '@/feature-component/add/DateField'
import { useCurrency } from '@/hooks/useCurrency'
import { useTransactions } from '@/hooks/useTransactions'
import { evaluateAmount } from '@/utils/amount'
import { incomeSourceOptions } from '@/utils/constant'
import { DAY_FORMAT, hasClockTime, todayKey } from '@/utils/dates'
import { fmtAmount } from '@/utils/money'
import type { CategoryOption, LedgerEntry } from '@/types/expenseTracker'

interface RecordDetailSheetProps {
  entry: LedgerEntry | null
  onClose: () => void
  categories: CategoryOption[]
}

type Mode = 'view' | 'edit' | 'delete'

export const entryDate = (entry: LedgerEntry) =>
  moment(entry.kind === 'expense' ? entry.record.date || entry.record.createdAt : entry.record.createdAt)

export const entryGroup = (entry: LedgerEntry): string =>
  entry.kind === 'expense'
    ? entry.record.category?.name ?? 'Uncategorized'
    : incomeSourceOptions.find((o) => o.value === entry.record.source)?.label ?? entry.record.source

const EditForm: React.FC<{ entry: LedgerEntry; categories: CategoryOption[]; onDone: () => void }> = ({ entry, categories, onDone }) => {
  const { isSaving, updateEntry } = useTransactions()
  const [amount, setAmount] = useState(String(entry.record.amount))
  const [group, setGroup] = useState(entry.kind === 'expense' ? entry.record.category?._id ?? '' : entry.record.source)
  const [note, setNote] = useState(entry.record.note ?? '')
  const original = entryDate(entry)
  const [day, setDay] = useState(original.format(DAY_FORMAT))
  const [error, setError] = useState('')

  const groups =
    entry.kind === 'expense'
      ? categories.map((c) => ({ value: c._id, label: c.name, icon: c.name }))
      : incomeSourceOptions.map((o) => ({ value: o.value, label: o.label, icon: o.value }))

  const handleSubmit = async () => {
    const total = evaluateAmount(amount) ?? 0
    if (total <= 0) return setError('Enter an amount first')
    if (!group) return setError('Pick a category')
    // Moving the day keeps the time, but never lands in the future
    const picked = moment(day)
    const moved = original.clone().set({ year: picked.year(), month: picked.month(), date: picked.date() })
    const date = moment.min(moved, moment()).toISOString()
    if (await updateEntry(entry, { amount: total, note: note.trim(), group, date })) onDone()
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
      isBusy={isSaving}
      error={error}
    >
      <div className="space-y-4">
        <div role="group" aria-label="Category" className="-mx-5 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none]">
          {/* The current one leads, so it's never scrolled out of sight */}
          {[...groups].sort((a, b) => Number(b.value === entryGroupValue(entry)) - Number(a.value === entryGroupValue(entry))).map((g) => (
            <button key={g.value} type="button" aria-pressed={g.value === group} onClick={() => setGroup(g.value)} className={`${chip(g.value === group)} capitalize`}>
              <CategoryIcon name={g.icon} size={16} fallback={entry.kind === 'expense' ? 'miscellaneous' : 'salary'} />
              {g.label}
            </button>
          ))}
        </div>
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note" aria-label="Note" className={fieldClass} />
        <DateField label="Date" value={day} onChange={setDay} presets={pastPresets()} max={todayKey()} />
      </div>
    </AmountLayout>
  )
}

const entryGroupValue = (entry: LedgerEntry) =>
  entry.kind === 'expense' ? entry.record.category?._id : entry.record.source

const RecordBody: React.FC<Omit<RecordDetailSheetProps, 'entry'> & { entry: LedgerEntry }> = ({ entry, categories, onClose }) => {
  const { symbol } = useCurrency()
  const { isSaving, addExpense, deleteEntry } = useTransactions()
  const [mode, setMode] = useState<Mode>('view')
  const isExpense = entry.kind === 'expense'
  const when = entryDate(entry)
  const group = entryGroup(entry)

  if (mode === 'edit') return <EditForm entry={entry} categories={categories} onDone={onClose} />
  if (mode === 'delete') {
    return (
      <div className="px-5 pt-1">
        <ConfirmBox
          title={isExpense ? 'Delete this expense?' : 'Delete this income?'}
          body={`${symbol}${fmtAmount(entry.record.amount)}, ${entry.record.note || group}. This can't be undone.`}
          confirmLabel="Delete"
          onCancel={() => setMode('view')}
          onConfirm={async () => {
            if (await deleteEntry(entry)) onClose()
          }}
        />
      </div>
    )
  }

  const logAgain = async () => {
    if (entry.kind !== 'expense') return
    const { amount, category, note } = entry.record
    if (await addExpense({ amount, categoryId: category._id, note }, { categoryName: category.name })) onClose()
  }

  return (
    <div className="px-5">
      <div className="flex flex-col items-center pb-6 pt-2 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-grey-x100">
          <CategoryIcon name={isExpense ? group : entry.record.source} fallback={isExpense ? 'miscellaneous' : 'salary'} size={20} style={{ width: 28, height: 28 }} />
        </span>
        <p className={`mt-3 text-4xl font-extrabold tracking-tight ${isExpense ? '' : 'text-success'}`}>
          {!isExpense && '+'}{symbol}{fmtAmount(entry.record.amount)}
        </p>
        {entry.record.note && <p className="mt-1.5 text-base font-semibold">{entry.record.note}</p>}
        <p className="mt-1 text-sm text-muted-foreground">
          <span className="capitalize">{group}</span>, {when.format('ddd D MMM YYYY')}
          {hasClockTime(when) && ` at ${when.format('h:mm A')}`}
        </p>
        {entry.record.recurringRuleId && (
          <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
            <Repeat className="h-3.5 w-3.5" />
            Logged automatically
          </p>
        )}
      </div>
      <div className={`grid gap-2 ${isExpense ? 'grid-cols-3' : 'grid-cols-2'}`}>
        <button type="button" onClick={() => setMode('edit')} className={`${quietButton} gap-1.5 px-1`}>
          <Pencil className="h-4 w-4" />Edit
        </button>
        {isExpense && (
          <button type="button" disabled={isSaving} onClick={() => void logAgain()} className={`${quietButton} gap-1.5 px-1`}>
            <Copy className="h-4 w-4" /><span className="whitespace-nowrap">Log again</span>
          </button>
        )}
        <button type="button" onClick={() => setMode('delete')} className={`${quietButton} gap-1.5 px-1`}>
          <Trash2 className="h-4 w-4" />Delete
        </button>
      </div>
    </div>
  )
}

/** One saved expense or income: look, edit, repeat or delete. */
const RecordDetailSheet: React.FC<RecordDetailSheetProps> = ({ entry, ...props }) => (
  <AppSheet
    open={Boolean(entry)}
    onOpenChange={(open) => !open && props.onClose()}
    title={entry?.kind === 'income' ? 'Income' : 'Expense'}
    bare
  >
    {entry && <RecordBody key={entry.record._id} entry={entry} {...props} />}
  </AppSheet>
)

export default RecordDetailSheet
