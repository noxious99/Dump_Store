import React from 'react'
import moment from 'moment'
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
  // Alone in its column on wide screens, so it can say less
  const day = when.format(when.isSame(moment(), 'year') ? 'D MMM' : 'D MMM YYYY')
  const details = [record.note ? group : '', time].filter(Boolean).join(', ')

  return (
    <button type="button" onClick={onOpen} className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-grey-x100 active:bg-grey-x100 lg:gap-4 lg:py-2">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-grey-x100">
        <CategoryIcon name={entry.kind === 'income' ? entry.record.source : group} fallback={isIncome ? 'salary' : 'miscellaneous'} size={20} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold first-letter:capitalize">{record.note || group}</span>
        {(details || record.recurringRuleId) && (
          <span className="flex items-center gap-1 text-xs capitalize text-muted-foreground lg:hidden">
            {record.recurringRuleId && <Repeat className="h-3 w-3" aria-label="Repeats" />}
            <span className="truncate">{details || 'Repeats'}</span>
          </span>
        )}
      </span>
      {/* Phones fold these under the name; here they line up as columns */}
      <span className="hidden w-32 shrink-0 items-center gap-1.5 text-sm capitalize text-muted-foreground lg:flex">
        <span className="truncate">{record.note ? group : ''}</span>
        {record.recurringRuleId && <Repeat className="h-3.5 w-3.5 shrink-0" aria-label="Repeats" />}
      </span>
      <span className="hidden w-20 shrink-0 text-right text-sm text-muted-foreground lg:block">{showDay ? day : time}</span>
      <span className={`shrink-0 text-sm font-bold lg:w-24 lg:text-right ${isIncome ? 'text-success' : ''}`}>
        {isIncome && '+'}{symbol}{fmtAmount(record.amount)}
      </span>
    </button>
  )
}

export default EntryRow
