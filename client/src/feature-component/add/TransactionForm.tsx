import React, { useEffect, useMemo, useRef, useState } from 'react'
import { CalendarDays, ChevronDown, Plus, TextCursorInput, Repeat as RepeatIcon, Users } from 'lucide-react'
import { toast } from 'sonner'
import axiosInstance from '@/utils/axiosInstance'
import { errorMessage } from '@/utils/apiError'
import { evaluateAmount } from '@/utils/amount'
import { fmtAmount } from '@/utils/money'
import { shortDate, todayKey } from '@/utils/dates'
import { getCategoryRanking, getLastUsedCategory } from '@/utils/categoryUsage'
import { computeQuickChips, type QuickChip } from '@/utils/quickChips'
import { incomeSourceOptions } from '@/utils/constant'
import { useCurrency } from '@/hooks/useCurrency'
import { useTransactions } from '@/hooks/useTransactions'
import { CategoryIcon } from '@/components/CategoryIcon'
import { chip, fieldClass, primaryButton } from '@/components/app/styles'
import { RECURRING_FREQUENCY_LABELS, type CategoryOption } from '@/types/expenseTracker'
import AmountLayout from './AmountLayout'
import DateField, { pastPresets } from './DateField'
import RepeatFields, { type Repeat } from './RepeatFields'
import SplitFields, { resolveSplit, type SplitShares } from './SplitFields'
import type { AddData } from './useAddData'

/** Two rows of four, the last one opening the rest. */
const VISIBLE_TILES = 7

interface TransactionFormProps {
  mode: 'expense' | 'income'
  data: AddData
  initialAmount?: number
  /** Switch to writing entries as text. */
  onWrite: () => void
  onDone: () => void
}

type PanelKey = 'date' | 'repeat' | 'split' | null

const Tile: React.FC<{ active?: boolean; onClick: () => void; label: string; children: React.ReactNode }> = ({
  active, onClick, label, children,
}) => (
  <button
    type="button"
    aria-pressed={active}
    onClick={onClick}
    className={`flex h-[4.25rem] min-w-0 flex-col items-center justify-center gap-1.5 rounded-xl px-0.5 transition-colors active:scale-[0.97] ${
      active ? 'bg-primary/10 ring-2 ring-inset ring-primary' : 'bg-grey-x100 hover:bg-grey-x200'
    }`}
  >
    {children}
    <span className={`w-full truncate text-center text-[11px] font-semibold capitalize ${active ? 'text-primary' : 'text-foreground'}`}>
      {label}
    </span>
  </button>
)

const TransactionForm: React.FC<TransactionFormProps> = ({ mode, data, initialAmount, onWrite, onDone }) => {
  const { symbol } = useCurrency()
  const { isSaving, addExpense, addIncome, splitBill } = useTransactions()
  const isExpense = mode === 'expense'

  const [amount, setAmount] = useState(initialAmount ? String(initialAmount) : '')
  const [pickedCategory, setPickedCategory] = useState('')
  const [source, setSource] = useState('salary')
  const [note, setNote] = useState('')
  const [date, setDate] = useState(todayKey)
  const [repeat, setRepeat] = useState<Repeat>(null)
  const [shares, setShares] = useState<SplitShares>({})
  const [panel, setPanel] = useState<PanelKey>(null)
  const [showAll, setShowAll] = useState(false)
  const [newCategory, setNewCategory] = useState<string | null>(null)
  const [error, setError] = useState('')

  // Most used first; the last one used is already picked
  const categories = useMemo<CategoryOption[]>(() => {
    const rank = new Map(getCategoryRanking().map((id, i) => [id, i]))
    return [...data.categories].sort((a, b) => (rank.get(a._id) ?? Infinity) - (rank.get(b._id) ?? Infinity))
  }, [data.categories])
  const lastUsed = getLastUsedCategory()
  const categoryId = pickedCategory || (categories.some((c) => c._id === lastUsed) ? lastUsed! : '')
  const category = categories.find((c) => c._id === categoryId)

  const visible = useMemo(() => {
    if (showAll || categories.length <= VISIBLE_TILES + 1) return categories
    const first = categories.slice(0, VISIBLE_TILES)
    // A pick from the full list stays on screen after it folds back up
    return category && !first.includes(category) ? [...first.slice(0, -1), category] : first
  }, [categories, showAll, category])

  const quickChips = useMemo(() => computeQuickChips(data.recentExpenses, { limit: 5 }), [data.recentExpenses])

  const total = evaluateAmount(amount) ?? 0
  const splitNames = Object.keys(shares)
  const isSplit = isExpense && splitNames.length > 0

  const logAgain = async (quick: QuickChip) => {
    const saved = await addExpense(
      { amount: quick.amount, categoryId: quick.categoryId, note: quick.note },
      { categoryName: quick.categoryName }
    )
    if (saved) onDone()
  }

  const createCategory = async () => {
    const name = newCategory?.trim()
    if (!name) return setNewCategory(null)
    try {
      const { data: created } = await axiosInstance.post<CategoryOption>('/v1/expenses/category', { name })
      data.addCategory(created)
      setPickedCategory(created._id)
      setNewCategory(null)
      setShowAll(false)
    } catch (err) {
      toast.error(errorMessage(err, "Couldn't add the category"))
    }
  }

  const handleSubmit = async () => {
    setError('')
    if (total <= 0) return setError('Enter an amount first')
    // Leave the day out for today, so the server stamps the actual time
    const day = date === todayKey() ? undefined : date
    const trimmedNote = note.trim()
    const rule = repeat && {
      amount: total,
      note: trimmedNote,
      frequency: repeat.frequency,
      anchorDate: date,
      ...(repeat.frequency === 'daily' ? { daysOfWeek: repeat.days } : {}),
    }

    if (!isExpense) {
      const saved = await addIncome(
        { amount: total, source, note: trimmedNote, date: day },
        { rule: rule ? { kind: 'income', source, ...rule } : undefined }
      )
      if (saved) onDone()
      return
    }

    if (!categoryId) return setError('Pick a category')
    if (isSplit) {
      const split = resolveSplit(total, shares)
      if (split.mine < 0) return setError('The shares add up to more than the bill')
      if (split.people.some((p) => p.amount <= 0)) return setError('Everyone needs a share above 0')
      const saved = await splitBill({ myShare: split.mine, people: split.people, categoryId, note: trimmedNote, date: day })
      if (saved) onDone()
      return
    }
    const saved = await addExpense(
      { amount: total, categoryId, note: trimmedNote, date: day },
      { categoryName: category?.name, rule: rule ? { kind: 'expense', categoryId, ...rule } : undefined }
    )
    if (saved) onDone()
  }

  // Opens below the fold on small phones, so bring it into view
  const panelRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (panel) panelRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [panel])

  const togglePanel = (key: PanelKey) => setPanel((open) => (open === key ? null : key))

  const presets = pastPresets()
  const dateLabel = presets.find((p) => p.value === date)?.label ?? shortDate(date)

  return (
    <AmountLayout
      value={amount}
      onChange={(value) => {
        setAmount(value)
        setError('')
      }}
      amountLabel={isExpense ? 'Amount spent' : 'Amount received'}
      submitLabel={isExpense ? (isSplit ? 'Split bill' : 'Add expense') : 'Add income'}
      onSubmit={handleSubmit}
      isBusy={isSaving}
      error={error}
    >
      <div className="space-y-3.5">
        {!amount && (
          <div className="-mx-5 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none]" role="group" aria-label="Quick ways to add">
            <button
              type="button"
              onClick={onWrite}
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-primary/10 px-3.5 text-sm font-semibold text-primary transition-colors hover:bg-primary/15 active:scale-[0.97]"
            >
              <TextCursorInput className="h-4 w-4" />
              Type or paste
            </button>
            {isExpense && quickChips.map((quick) => (
              <button
                key={quick.key}
                type="button"
                disabled={isSaving}
                onClick={() => void logAgain(quick)}
                aria-label={`Log ${quick.note || quick.categoryName} ${symbol}${fmtAmount(quick.amount)} again`}
                className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-border bg-card pl-2.5 pr-3.5 text-sm transition-colors hover:bg-grey-x100 active:scale-[0.97] disabled:opacity-60"
              >
                <CategoryIcon name={quick.categoryName} size={20} />
                <span className="max-w-24 truncate capitalize text-muted-foreground">{quick.note || quick.categoryName}</span>
                <span className="font-bold">{symbol}{fmtAmount(quick.amount)}</span>
              </button>
            ))}
          </div>
        )}

        {isExpense ? (
          <div role="group" aria-label="Category" className="grid grid-cols-4 gap-2">
            {visible.map((option) => (
              <Tile
                key={option._id}
                label={option.name}
                active={option._id === categoryId}
                onClick={() => {
                  setPickedCategory(option._id)
                  setShowAll(false)
                  setError('')
                }}
              >
                <CategoryIcon name={option.name} size={20} />
              </Tile>
            ))}
            {visible.length < categories.length ? (
              <Tile label="More" onClick={() => setShowAll(true)}>
                <ChevronDown className="h-5 w-5 text-muted-foreground" />
              </Tile>
            ) : (
              <Tile label="New" onClick={() => setNewCategory('')}>
                <Plus className="h-5 w-5 text-muted-foreground" />
              </Tile>
            )}
          </div>
        ) : (
          <div role="group" aria-label="Source" className="grid grid-cols-4 gap-2">
            {incomeSourceOptions.map((option) => (
              <Tile key={option.value} label={option.label} active={option.value === source} onClick={() => setSource(option.value)}>
                <CategoryIcon name={option.value} size={20} fallback="salary" />
              </Tile>
            ))}
          </div>
        )}

        {newCategory !== null && (
          <div className="flex gap-2">
            <input
              autoFocus
              value={newCategory}
              maxLength={24}
              onChange={(e) => setNewCategory(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void createCategory()}
              placeholder="Category name"
              aria-label="Category name"
              className={fieldClass}
            />
            <button type="button" onClick={() => void createCategory()} className={primaryButton}>
              Add
            </button>
          </div>
        )}

        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Add a note"
          aria-label="Note"
          enterKeyHint="done"
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return
            // On a phone Enter means "done typing"; with a keyboard it saves
            if (window.matchMedia('(pointer: coarse)').matches) e.currentTarget.blur()
            else void handleSubmit()
          }}
          className={fieldClass}
        />

        <div className="flex gap-2 overflow-x-auto [scrollbar-width:none]">
          <button type="button" aria-expanded={panel === 'date'} onClick={() => togglePanel('date')} className={chip(date !== todayKey())}>
            <CalendarDays className="h-4 w-4" />
            {dateLabel}
          </button>
          {!isSplit && (
            <button type="button" aria-expanded={panel === 'repeat'} onClick={() => togglePanel('repeat')} className={chip(Boolean(repeat))}>
              <RepeatIcon className="h-4 w-4" />
              {repeat ? RECURRING_FREQUENCY_LABELS[repeat.frequency] : 'Repeat'}
            </button>
          )}
          {isExpense && !repeat && (
            <button type="button" aria-expanded={panel === 'split'} onClick={() => togglePanel('split')} className={chip(isSplit)}>
              <Users className="h-4 w-4" />
              {isSplit ? `Split with ${splitNames.length}` : 'Split'}
            </button>
          )}
        </div>

        <div ref={panelRef} className="scroll-mb-3">
        {panel === 'date' && (
          <DateField label="Date" value={date} onChange={setDate} presets={presets} max={todayKey()} />
        )}
        {panel === 'repeat' && <RepeatFields value={repeat} onChange={setRepeat} />}
        {panel === 'split' && isExpense && (
          <SplitFields total={total} shares={shares} onChange={setShares} people={data.people} />
        )}
        </div>
      </div>
    </AmountLayout>
  )
}

export default TransactionForm
