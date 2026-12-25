import React, { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { Search, X } from 'lucide-react'
import AppSheet from '@/components/app/AppSheet'
import { chip, fieldClass } from '@/components/app/styles'
import { CategoryIcon } from '@/components/CategoryIcon'
import { useCurrency } from '@/hooks/useCurrency'
import { selectDataVersion } from '@/store/uiSlice'
import axiosInstance from '@/utils/axiosInstance'
import { fmtRound } from '@/utils/money'
import type { CategoryOption, LedgerEntry, SearchResult } from '@/types/expenseTracker'
import EntryRow from './EntryRow'
import { entryDate } from './RecordDetailSheet'

interface SearchSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  categories: CategoryOption[]
  onOpen: (entry: LedgerEntry) => void
}

const SearchBody: React.FC<Pick<SearchSheetProps, 'categories' | 'onOpen'>> = ({ categories, onOpen }) => {
  const { symbol } = useCurrency()
  const dataVersion = useSelector(selectDataVersion)
  const [query, setQuery] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [result, setResult] = useState<SearchResult | null>(null)
  const [hasFailed, setHasFailed] = useState(false)
  const text = query.trim()
  const isAsking = Boolean(text || categoryId)

  useEffect(() => {
    if (!isAsking) {
      setResult(null)
      return
    }
    let isStale = false
    // Wait for a pause in typing before asking the server
    const timer = window.setTimeout(() => {
      axiosInstance
        .get<SearchResult>('/v1/expenses/search', { params: { q: text || undefined, categoryId: categoryId || undefined } })
        .then(({ data }) => {
          if (isStale) return
          setResult(data)
          setHasFailed(false)
        })
        .catch(() => !isStale && setHasFailed(true))
    }, 250)
    return () => {
      isStale = true
      window.clearTimeout(timer)
    }
  }, [text, categoryId, isAsking, dataVersion])

  const entries: LedgerEntry[] = result
    ? [
        ...result.expenses.map((record): LedgerEntry => ({ kind: 'expense', record })),
        ...result.incomes.map((record): LedgerEntry => ({ kind: 'income', record })),
      ].sort((a, b) => entryDate(b).valueOf() - entryDate(a).valueOf())
    : []

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 px-5 pb-3">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
          <input
            autoFocus
            type="text"
            enterKeyHint="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Note, category or amount"
            aria-label="Search records"
            className={`${fieldClass} pl-11 pr-11`}
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} aria-label="Clear" className="absolute right-1 top-1 flex h-10 w-10 items-center justify-center text-muted-foreground">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <div role="group" aria-label="Category" className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none]">
          {categories.map((c) => (
            <button key={c._id} type="button" aria-pressed={c._id === categoryId} onClick={() => setCategoryId((id) => (id === c._id ? '' : c._id))} className={`${chip(c._id === categoryId)} capitalize`}>
              <CategoryIcon name={c.name} size={16} />
              {c.name}
            </button>
          ))}
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-border">
        {!isAsking ? (
          <p className="px-8 py-12 text-center text-sm text-muted-foreground">
            Search everything you've logged, across every month. Pick a category to see all of it.
          </p>
        ) : hasFailed ? (
          <p className="px-8 py-12 text-center text-sm text-muted-foreground">Couldn't search. Check your connection and try again.</p>
        ) : result && entries.length === 0 ? (
          <p className="px-8 py-12 text-center text-sm text-muted-foreground">Nothing matches. Try a shorter word.</p>
        ) : result ? (
          <>
            <p aria-live="polite" className="px-5 pb-1 pt-4 text-sm">
              <span className="font-bold">{result.count} {result.count === 1 ? 'record' : 'records'}</span>
              <span className="text-muted-foreground">
                {result.spendTotal > 0 && `, ${symbol}${fmtRound(result.spendTotal)} spent`}
                {result.incomeTotal > 0 && `, ${symbol}${fmtRound(result.incomeTotal)} received`}
              </span>
            </p>
            <div className="px-1">
              {entries.map((entry) => <EntryRow key={entry.record._id} entry={entry} showDay onOpen={() => onOpen(entry)} />)}
            </div>
            {result.limited && (
              <p className="px-5 pb-4 pt-2 text-center text-xs text-muted-foreground">Showing the latest ones. Narrow the search to see older records.</p>
            )}
          </>
        ) : null}
      </div>
    </div>
  )
}

/** Search across every month, not just the one on screen. */
const SearchSheet: React.FC<SearchSheetProps> = ({ open, onOpenChange, ...props }) => (
  <AppSheet open={open} onOpenChange={onOpenChange} title="Search" tall bare className="md:h-[70dvh]">
    <SearchBody {...props} />
  </AppSheet>
)

export default SearchSheet
