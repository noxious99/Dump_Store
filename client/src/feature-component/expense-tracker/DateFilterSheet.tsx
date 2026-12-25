import React, { useState } from 'react'
import moment from 'moment'
import type { DateRange } from 'react-day-picker'
import AppSheet from '@/components/app/AppSheet'
import { chip, primaryButton, quietButton } from '@/components/app/styles'
import { Calendar } from '@/components/ui/calendar'

interface DateFilterSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  month: moment.Moment
  range: DateRange | undefined
  onApply: (range: DateRange | undefined) => void
  /** How many records a range would show, for the button. */
  countIn: (range: DateRange | undefined) => number
}

export const rangeLabel = (range: DateRange): string => {
  const from = moment(range.from)
  const to = range.to && !moment(range.to).isSame(from, 'day') ? moment(range.to) : null
  return to ? `${from.format('D')} to ${to.format('D MMM')}` : from.format('D MMM')
}

const FilterBody: React.FC<Omit<DateFilterSheetProps, 'open'>> = ({ onOpenChange, month, range, onApply, countIn }) => {
  const [draft, setDraft] = useState(range)
  const today = moment().startOf('day')
  const start = month.clone().startOf('month')
  const isCurrent = month.isSame(today, 'month')

  const presets = isCurrent
    ? [
        { label: 'Today', from: today, to: today },
        { label: 'Yesterday', from: today.clone().subtract(1, 'day'), to: today.clone().subtract(1, 'day') },
        { label: 'Last 7 days', from: moment.max(today.clone().subtract(6, 'days'), start), to: today },
      ].filter((p) => !p.from.isBefore(start))
    : []

  const isPicked = (p: (typeof presets)[number]) =>
    Boolean(draft?.from) && p.from.isSame(draft!.from, 'day') && p.to.isSame(draft!.to ?? draft!.from, 'day')

  const count = countIn(draft)

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto px-5">
        <p className="mb-3 text-sm text-muted-foreground">Tap one day, or a second one for a range.</p>
        {presets.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {presets.map((p) => (
              <button key={p.label} type="button" onClick={() => setDraft({ from: p.from.toDate(), to: p.to.toDate() })} className={chip(isPicked(p))}>
                {p.label}
              </button>
            ))}
          </div>
        )}
        <div className="flex justify-center py-3">
          <Calendar
            mode="range"
            selected={draft}
            onSelect={setDraft}
            defaultMonth={start.toDate()}
            startMonth={start.toDate()}
            endMonth={start.toDate()}
            disabled={[{ before: start.toDate() }, { after: month.clone().endOf('month').toDate() }]}
            showOutsideDays={false}
            classNames={{ root: 'w-[300px]' }}
          />
        </div>
      </div>
      <div className="grid shrink-0 grid-cols-[auto_1fr] gap-2 px-5 pt-2">
        <button
          type="button"
          onClick={() => {
            onApply(undefined)
            onOpenChange(false)
          }}
          className={quietButton}
        >
          Clear
        </button>
        <button
          type="button"
          onClick={() => {
            onApply(draft?.from ? draft : undefined)
            onOpenChange(false)
          }}
          className={primaryButton}
        >
          {draft?.from ? `Show ${count} ${count === 1 ? 'record' : 'records'}` : 'Show all records'}
        </button>
      </div>
    </div>
  )
}

const DateFilterSheet: React.FC<DateFilterSheetProps> = ({ open, ...props }) => (
  <AppSheet open={open} onOpenChange={props.onOpenChange} title="Filter by date" bare>
    <FilterBody {...props} />
  </AppSheet>
)

export default DateFilterSheet
