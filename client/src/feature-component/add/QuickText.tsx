import React, { useMemo, useState } from 'react'
import { ChevronDown, ClipboardPaste, Loader2, X } from 'lucide-react'
import { toast } from 'sonner'
import { CategoryIcon } from '@/components/CategoryIcon'
import PersonAvatar from '@/components/app/PersonAvatar'
import { chip, primaryButton, textButton } from '@/components/app/styles'
import { useCurrency } from '@/hooks/useCurrency'
import { useTransactions } from '@/hooks/useTransactions'
import { incomeSourceOptions } from '@/utils/constant'
import { relativeDay, shortDate, daysFromToday, todayKey } from '@/utils/dates'
import { fmtAmount } from '@/utils/money'
import { parseQuickText, type ParsedEntry } from '@/utils/quickText'
import type { AddData } from './useAddData'

const EXAMPLES = [
  { text: 'coffee 120', what: 'An expense' },
  { text: 'lunch 250, bus 40 yesterday', what: 'A few at once, on another day' },
  { text: 'salary 50000', what: 'Income' },
  { text: 'lent Rahim 500', what: 'An IOU' },
]

/** Lines that read the same are still separate entries, so they get a count. */
const withKeys = (entries: ParsedEntry[]): { key: string; entry: ParsedEntry }[] => {
  const seen = new Map<string, number>()
  return entries.map((entry) => {
    const base = [entry.kind, entry.amount, entry.note, entry.person, entry.date, entry.transactionId].join('|')
    const count = seen.get(base) ?? 0
    seen.set(base, count + 1)
    return { key: `${base}#${count}`, entry }
  })
}

const EntryPreview: React.FC<{
  entry: ParsedEntry
  data: AddData
  onPick: (group: string) => void
  onRemove: () => void
}> = ({ entry, data, onPick, onRemove }) => {
  const { symbol } = useCurrency()
  const [isPicking, setIsPicking] = useState(false)
  const { kind, amount, note, date, person, fee } = entry
  const isIou = kind === 'lent' || kind === 'borrowed'
  const isIncome = kind === 'income'

  const options = isIncome
    ? incomeSourceOptions.map((o) => ({ id: o.value, icon: o.value, label: o.label }))
    : data.categories.map((c) => ({ id: c._id, icon: c.name, label: c.name }))
  const picked = options.find((o) => o.id === (isIncome ? entry.source : entry.categoryId))

  const title = isIou ? (kind === 'lent' ? `${person} owes you` : `You owe ${person}`) : note || picked?.label || 'No category'
  const day = daysFromToday(date) >= -1 ? relativeDay(date) : shortDate(date)
  const extra = [
    day.charAt(0).toUpperCase() + day.slice(1),
    isIou && note ? `for ${note}` : '',
    fee ? `with ${symbol}${fmtAmount(fee)} fee` : '',
  ].filter(Boolean).join(', ')

  return (
    <li>
      <div className="flex items-center gap-3 py-2.5 pl-4">
        {isIou ? (
          <PersonAvatar name={person ?? ''} />
        ) : (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-grey-x100">
            <CategoryIcon name={picked?.icon ?? ''} fallback={isIncome ? 'salary' : 'miscellaneous'} size={20} />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold first-letter:capitalize">{title}</p>
          <div className="flex min-w-0 items-center gap-1.5">
          {!isIou && (
            <button
              type="button"
              aria-expanded={isPicking}
              aria-label={`Change category, now ${picked?.label ?? 'none'}`}
              onClick={() => setIsPicking((open) => !open)}
              className="-ml-1 inline-flex h-7 min-w-0 shrink-0 items-center gap-0.5 rounded-md px-1 text-xs font-semibold capitalize text-primary hover:bg-grey-x100"
            >
              <span className="truncate">{picked?.label ?? 'Pick a category'}</span>
              <ChevronDown className={`h-3.5 w-3.5 shrink-0 transition-transform ${isPicking ? 'rotate-180' : ''}`} />
            </button>
          )}
            <p className="truncate text-xs text-muted-foreground">{extra}</p>
          </div>
        </div>
        <span className={`shrink-0 text-sm font-bold ${isIncome ? 'text-success' : ''}`}>
          {isIncome && '+'}{symbol}{fmtAmount(amount)}
        </span>
        <button type="button" onClick={onRemove} aria-label={`Leave out ${title}`} className="flex h-11 w-10 shrink-0 items-center justify-center text-muted-foreground hover:text-foreground">
          <X className="h-4 w-4" />
        </button>
      </div>
      {isPicking && (
        <div role="group" aria-label="Category" className="flex flex-wrap gap-2 px-4 pb-3">
          {options.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={option === picked}
              onClick={() => {
                onPick(option.id)
                setIsPicking(false)
              }}
              className={`${chip(option === picked)} capitalize`}
            >
              <CategoryIcon name={option.icon} fallback={isIncome ? 'salary' : 'miscellaneous'} size={16} />
              {option.label}
            </button>
          ))}
        </div>
      )}
    </li>
  )
}

interface QuickTextProps {
  initialText?: string
  data: AddData
  onDone: () => void
}

/** Write it the way you'd say it, check what was understood, save it all at once. */
const QuickText: React.FC<QuickTextProps> = ({ initialText = '', data, onDone }) => {
  const { isSaving, addParsed } = useTransactions()
  const [text, setText] = useState(initialText)
  const [picks, setPicks] = useState<Record<string, string>>({})
  // Left out by hand, or saved already when a later one failed
  const [hidden, setHidden] = useState<string[]>([])

  const { rows, unread, transfers } = useMemo(() => {
    const parsed = parseQuickText(text, { ...data, today: todayKey() })
    return { ...parsed, rows: withKeys(parsed.entries) }
  }, [text, data])

  const shown = rows
    .filter(({ key }) => !hidden.includes(key))
    .map(({ key, entry }) => {
      const pick = picks[key]
      if (!pick) return { key, entry }
      return { key, entry: entry.kind === 'income' ? { ...entry, source: pick } : { ...entry, categoryId: pick } }
    })

  // Categories may still be loading
  const isReady = shown.length > 0 && shown.every(({ entry }) => entry.kind !== 'expense' || entry.categoryId)

  const hide = (key: string) => setHidden((keys) => [...keys, key])

  const paste = async () => {
    try {
      const copied = (await navigator.clipboard.readText()).trim()
      if (copied) setText((current) => (current.trim() ? `${current.trim()}\n\n${copied}` : copied))
      else toast('Nothing copied yet')
    } catch {
      toast('Hold the box and choose Paste')
    }
  }

  const save = async () => {
    if (isSaving || !isReady) return
    const saved = await addParsed(shown.map(({ entry }) => entry), (entry) => {
      const row = shown.find((r) => r.entry === entry)
      if (row) hide(row.key)
    })
    if (saved) onDone()
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-1">
        <textarea
          autoFocus
          rows={3}
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            if (!e.target.value) setHidden([])
          }}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' || !(e.ctrlKey || e.metaKey)) return
            e.preventDefault()
            void save()
          }}
          placeholder="lunch 250, bus 40"
          aria-label="What to add"
          className="block max-h-48 min-h-26 w-full resize-none field-sizing-content rounded-2xl border border-border bg-card px-4 py-3 text-base leading-relaxed placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none"
        />
        <div className="mt-2 flex min-h-8 items-center justify-between gap-3">
          <button type="button" onClick={() => void paste()} className={textButton}>
            <ClipboardPaste className="h-4 w-4" />Paste
          </button>
          {text && (
            <button type="button" onClick={() => { setText(''); setHidden([]) }} className={textButton}>Clear</button>
          )}
        </div>

        {!text.trim() ? (
          <div className="mt-4">
            <h3 className="mb-2 text-sm font-bold">Try one</h3>
            <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border">
              {EXAMPLES.map((example) => (
                <li key={example.text}>
                  <button type="button" onClick={() => setText(example.text)} className="w-full px-4 py-3 text-left hover:bg-grey-x100">
                    <span className="block text-sm font-semibold">{example.text}</span>
                    <span className="block text-xs text-muted-foreground">{example.what}</span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-muted-foreground">
              You can also paste payment messages from your bank, bKash or Nagad. They are read on this device, and the same payment is never logged twice.
            </p>
          </div>
        ) : (
          <div aria-live="polite" className="mt-4">
            {shown.length > 0 && (
              <ul className="divide-y divide-border rounded-2xl border border-border">
                {shown.map(({ key, entry }) => (
                  <EntryPreview
                    key={key}
                    entry={entry}
                    data={data}
                    onPick={(group) => setPicks((current) => ({ ...current, [key]: group }))}
                    onRemove={() => hide(key)}
                  />
                ))}
              </ul>
            )}
            {unread.length > 0 && (
              <p className="mt-3 text-sm text-muted-foreground">
                Add an amount to <span className="font-semibold text-foreground">{unread[0].slice(0, 40)}</span> to include it.
              </p>
            )}
            {transfers > 0 && (
              <p className="mt-3 text-sm text-muted-foreground">
                Cash in and cash out are skipped, since that's your own money moving.
              </p>
            )}
          </div>
        )}
      </div>
      <div className="shrink-0 px-5 pt-3">
        <button type="button" onClick={() => void save()} disabled={isSaving || !isReady} className={`${primaryButton} w-full`}>
          {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
          {shown.length > 1 ? `Add ${shown.length} entries` : 'Add'}
        </button>
      </div>
    </div>
  )
}

export default QuickText
