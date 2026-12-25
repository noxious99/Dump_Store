import React from 'react'
import moment from 'moment'
import { CalendarDays } from 'lucide-react'
import { chip, fieldClass } from '@/components/app/styles'
import { DAY_FORMAT, shortDate } from '@/utils/dates'

interface DateFieldProps {
  value: string
  onChange: (value: string) => void
  /** Common answers, each a YYYY-MM-DD day ('' = no date). */
  presets: { label: string; value: string }[]
  label: string
  min?: string
  max?: string
}

/** One-tap common dates, with the device's own picker for anything else. */
const DateField: React.FC<DateFieldProps> = ({ value, onChange, presets, label, min, max }) => {
  const isPreset = presets.some((p) => p.value === value)
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {presets.map((preset) => (
        <button
          key={preset.label}
          type="button"
          aria-pressed={preset.value === value}
          onClick={() => onChange(preset.value)}
          className={chip(preset.value === value)}
        >
          {preset.label}
        </button>
      ))}
      <span className={`relative ${chip(!isPreset)}`}>
        <CalendarDays className="h-4 w-4" />
        {isPreset ? 'Pick a date' : shortDate(value)}
        <input
          type="date"
          aria-label={`${label}: pick a date`}
          value={value}
          min={min}
          max={max}
          onChange={(e) => e.target.value && onChange(e.target.value)}
          onClick={(e) => {
            try {
              e.currentTarget.showPicker()
            } catch {
              // Older browsers open it on their own
            }
          }}
          className={`${fieldClass} absolute inset-0 h-full cursor-pointer opacity-0`}
        />
      </span>
    </div>
  )
}

export const pastPresets = () => [
  { label: 'Today', value: moment().format(DAY_FORMAT) },
  { label: 'Yesterday', value: moment().subtract(1, 'day').format(DAY_FORMAT) },
]

export default DateField
