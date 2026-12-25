import React from 'react'
import { cn } from '@/lib/utils'

interface SegmentedProps<T extends string> {
  options: { value: T; label: string; icon?: React.ReactNode; dot?: boolean }[]
  value: T
  onChange: (value: T) => void
  /** Accessible name for the group. */
  label: string
  className?: string
}

/** Pick one of a few views. */
function Segmented<T extends string>({ options, value, onChange, label, className }: SegmentedProps<T>) {
  return (
    <div role="group" aria-label={label} className={cn('flex gap-1 rounded-xl bg-grey-x100 p-1', className)}>
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'relative inline-flex h-10 min-w-0 grow basis-auto items-center justify-center gap-1.5 rounded-lg px-1.5 text-[13px] font-semibold sm:basis-0 sm:text-sm transition-colors',
              active ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {option.icon}
            <span className="truncate">{option.label}</span>
            {option.dot && <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-error" />}
          </button>
        )
      })}
    </div>
  )
}

export default Segmented
