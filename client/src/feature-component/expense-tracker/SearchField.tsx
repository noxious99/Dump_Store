import React from 'react'
import { Search, X } from 'lucide-react'
import { fieldClass } from '@/components/app/styles'

interface SearchFieldProps extends Omit<React.ComponentProps<'input'>, 'value' | 'onChange'> {
  value: string
  onChange: (value: string) => void
  /** Key that jumps here, shown while the field is empty. */
  shortcut?: string
}

const SearchField: React.FC<SearchFieldProps> = ({ value, onChange, shortcut, ...props }) => (
  <div className="relative">
    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
    <input
      type="text"
      enterKeyHint="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder="Note, category or amount"
      aria-label="Search records"
      {...props}
      className={`${fieldClass} pl-11 pr-11`}
    />
    {value ? (
      <button type="button" onClick={() => onChange('')} aria-label="Clear search" className="absolute right-1 top-1 flex h-10 w-10 items-center justify-center text-muted-foreground hover:text-foreground">
        <X className="h-4 w-4" />
      </button>
    ) : shortcut ? (
      <kbd aria-hidden className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-md border border-border bg-grey-x100 px-1.5 py-0.5 font-sans text-xs font-semibold text-muted-foreground">
        {shortcut}
      </kbd>
    ) : null}
  </div>
)

export default SearchField
