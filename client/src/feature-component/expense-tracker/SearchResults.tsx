import React from 'react'
import { useCurrency } from '@/hooks/useCurrency'
import type { RecordSearch } from '@/hooks/useRecordSearch'
import { fmtRound } from '@/utils/money'
import type { LedgerEntry } from '@/types/expenseTracker'
import EntryRow from './EntryRow'
import { entryDate } from './RecordDetailSheet'

const Note: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="px-8 py-12 text-center text-sm text-muted-foreground">{children}</p>
)

/** What a search found, newest first under its month. */
const SearchResults: React.FC<{ search: RecordSearch; onOpen: (entry: LedgerEntry) => void }> = ({ search, onOpen }) => {
  const { symbol } = useCurrency()
  const { result, hasFailed } = search

  if (hasFailed) return <Note>Couldn't search. Check your connection and try again.</Note>
  if (!result) {
    return (
      <div aria-busy aria-label="Searching" className="space-y-4 p-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="skeleton h-10 w-10 rounded-xl" />
            <div className="skeleton h-4 flex-1 rounded" />
          </div>
        ))}
      </div>
    )
  }

  const entries: LedgerEntry[] = [
    ...result.expenses.map((record): LedgerEntry => ({ kind: 'expense', record })),
    ...result.incomes.map((record): LedgerEntry => ({ kind: 'income', record })),
  ].sort((a, b) => entryDate(b).valueOf() - entryDate(a).valueOf())
  if (entries.length === 0) return <Note>Nothing matches. Try a shorter word.</Note>

  const months = new Map<string, LedgerEntry[]>()
  for (const entry of entries) {
    const month = entryDate(entry).format('MMMM YYYY')
    months.set(month, [...(months.get(month) ?? []), entry])
  }

  return (
    <>
      <p aria-live="polite" className="px-4 pb-1 pt-4 text-sm">
        <span className="font-bold">{result.count} {result.count === 1 ? 'record' : 'records'}</span>
        <span className="text-muted-foreground">
          {result.spendTotal > 0 && `, ${symbol}${fmtRound(result.spendTotal)} spent`}
          {result.incomeTotal > 0 && `, ${symbol}${fmtRound(result.incomeTotal)} received`}
        </span>
      </p>
      {[...months.entries()].map(([month, list]) => (
        <section key={month}>
          <h3 className="px-4 pb-1 pt-4 text-xs font-semibold text-muted-foreground">{month}</h3>
          {list.map((entry) => <EntryRow key={entry.record._id} entry={entry} showDay onOpen={() => onOpen(entry)} />)}
        </section>
      ))}
      {result.limited && (
        <p className="px-5 pb-4 pt-2 text-center text-xs text-muted-foreground">Showing the latest ones. Narrow the search to see older records.</p>
      )}
    </>
  )
}

export default SearchResults
