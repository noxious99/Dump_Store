import React, { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { chip, fieldClass } from '@/components/app/styles'

interface PersonPickerProps {
  people: string[]
  selected: string[]
  onToggle: (name: string) => void
}

/** Pick people you've dealt with before, or type someone new. */
const PersonPicker: React.FC<PersonPickerProps> = ({ people, selected, onToggle }) => {
  const [typed, setTyped] = useState('')
  const query = typed.trim().toLowerCase()
  const extra = selected.filter((name) => !people.includes(name))
  const options = [...extra, ...people].filter((name) => !query || name.toLowerCase().includes(query)).slice(0, 12)

  const addTyped = () => {
    const name = typed.trim()
    if (!name) return
    // "rafi" should pick the Rafi you already have, not make a second one
    const known = [...people, ...selected].find((p) => p.toLowerCase() === name.toLowerCase()) ?? name
    if (!selected.includes(known)) onToggle(known)
    setTyped('')
  }

  return (
    <div className="space-y-2.5">
      <div className="relative">
        <input
          type="text"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              addTyped()
            }
          }}
          onBlur={addTyped}
          placeholder="Add a name"
          aria-label="Add a name"
          autoCapitalize="words"
          className={`${fieldClass} pr-12`}
        />
        {typed.trim() && (
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={addTyped}
            aria-label={`Add ${typed.trim()}`}
            className="absolute right-1.5 top-1.5 flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground"
          >
            <Plus className="h-4 w-4" />
          </button>
        )}
      </div>
      {options.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {options.map((name) => {
            const active = selected.includes(name)
            return (
              <button
                key={name}
                type="button"
                aria-pressed={active}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onToggle(name)
                  setTyped('')
                }}
                className={chip(active)}
              >
                {name}
                {active && <X className="h-3.5 w-3.5" />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default PersonPicker
