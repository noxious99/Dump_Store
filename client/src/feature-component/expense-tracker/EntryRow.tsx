import React from 'react'
import { Repeat } from 'lucide-react'
import { CategoryIcon } from '@/components/CategoryIcon'
import { useCurrency } from '@/hooks/useCurrency'
import { hasClockTime } from '@/utils/dates'
import { fmtAmount } from '@/utils/money'
import type { LedgerEntry } from '@/types/expenseTracker'
import { entryDate, entryGroup } from './RecordDetailSheet'

interface EntryRowProps {
  entry: LedgerEntry
  onOpen: () => void
  /** Show the day instead of the time, for lists that mix days. */
  showDay?: boolean
}

/** One expense or income in a list. The note leads, since that's what people remember. */
const EntryRow: React.FC<EntryRowProps> = ({ entry, onOpen, showDay }) => {
  const { symbol } = useCurrency()
  const { record } = entry
  const isIncome = entry.kind === 'income'
  const group = entryGroup(entry)
  const when = entryDate(entry)
  const time = showDay ? when.format('D MMM YYYY') : hasClockTime(when) ? when.format('h:mm A') : ''
  const details = [record.note ? group : '', time].filter(Boolean).join(', ')

  return (
    <button type="button" onClick={onOpen} className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-grey-x100 active:bg-grey-x100">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-grey-x100">
        <CategoryIcon name={entry.kind === 'income' ? entry.record.source : group} fallback={isIncome ? 'salary' : 'miscellaneous'} size={20} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold capitalize">{record.note || group}</span>
        {(details || record.recurringRuleId) && (
          <span className="flex items-center gap-1 text-xs capitalize text-muted-foreground">
            {record.recurringRuleId && <Repeat className="h-3 w-3" aria-label="Repeats" />}
            <span className="truncate">{details || 'Repeats'}</span>
          </span>
        )}
      </span>
      <span className={`shrink-0 text-sm font-bold ${isIncome ? 'text-success' : ''}`}>
        {isIncome && '+'}{symbol}{fmtAmount(record.amount)}
      </span>
    </button>
  )
}

export default EntryRow
