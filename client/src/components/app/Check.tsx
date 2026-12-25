import React from 'react'
import { Check as CheckIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface CheckProps {
  checked: boolean
  onChange: () => void
  label: string
  className?: string
}

/** Round tick with a finger-sized hit area around a small circle. */
const Check: React.FC<CheckProps> = ({ checked, onChange, label, className }) => (
  <button
    type="button"
    role="checkbox"
    aria-checked={checked}
    aria-label={label}
    onClick={onChange}
    className={cn('group flex h-11 w-11 shrink-0 items-center justify-center', className)}
  >
    <span
      className={`flex h-6.5 w-6.5 items-center justify-center rounded-full border-2 transition-colors ${
        checked ? 'animate-tick border-success bg-success text-white' : 'border-grey-x300 group-hover:border-primary'
      }`}
    >
      {checked && <CheckIcon className="h-4 w-4" strokeWidth={3.2} />}
    </span>
  </button>
)

export default Check
