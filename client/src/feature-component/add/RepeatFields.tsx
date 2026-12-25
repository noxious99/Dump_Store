import React from 'react'
import { chip } from '@/components/app/styles'
import { WEEKDAY_ORDER } from '@/types/expenseTracker'
import type { RecurringFrequency } from '@/types/expenseTracker'

const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

/** null = doesn't repeat. `days` only matters for daily rules (0=Sun..6=Sat). */
export type Repeat = { frequency: RecurringFrequency; days: number[] } | null

const OPTIONS: { value: RecurringFrequency | null; label: string }[] = [
  { value: null, label: 'Never' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
]

const RepeatFields: React.FC<{ value: Repeat; onChange: (value: Repeat) => void }> = ({ value, onChange }) => {
  const toggleDay = (day: number) => {
    if (!value) return
    const isOn = value.days.includes(day)
    if (isOn && value.days.length === 1) return // a rule with no days would never run
    onChange({ ...value, days: isOn ? value.days.filter((d) => d !== day) : [...value.days, day] })
  }

  return (
    <div className="space-y-3">
      <div role="group" aria-label="Repeat" className="flex flex-wrap gap-2">
        {OPTIONS.map((option) => {
          const active = (value?.frequency ?? null) === option.value
          return (
            <button
              key={option.label}
              type="button"
              aria-pressed={active}
              onClick={() =>
                onChange(option.value ? { frequency: option.value, days: value?.days ?? [0, 1, 2, 3, 4, 5, 6] } : null)
              }
              className={chip(active)}
            >
              {option.label}
            </button>
          )
        })}
      </div>
      {value?.frequency === 'daily' && (
        <div className="flex justify-between gap-1">
          {WEEKDAY_ORDER.map((day) => {
            const isOn = value.days.includes(day.value)
            return (
              <button
                key={day.value}
                type="button"
                aria-pressed={isOn}
                aria-label={WEEKDAY_NAMES[day.value]}
                onClick={() => toggleDay(day.value)}
                className={`h-10 w-10 rounded-full text-sm font-bold transition-colors ${
                  isOn ? 'bg-primary text-primary-foreground' : 'bg-grey-x100 text-muted-foreground'
                }`}
              >
                {day.label}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default RepeatFields
