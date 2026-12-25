import React from 'react'
import { useCurrency } from '@/hooks/useCurrency'
import { fmtAmount } from '@/utils/money'
import PersonPicker from './PersonPicker'

/** Who shares the bill. '' = an even share; anything else was typed in. */
export type SplitShares = Record<string, string>

const cents = (n: number) => Math.round(n * 100) / 100

/**
 * Typed shares stay as typed; whatever is left is split evenly between
 * everyone else and the person who paid, who also keeps the odd cents.
 */
export const resolveSplit = (total: number, shares: SplitShares) => {
  const names = Object.keys(shares)
  const typed = names.filter((name) => shares[name] !== '')
  const fixed = typed.reduce((sum, name) => sum + (Number(shares[name]) || 0), 0)
  const evenCount = names.length - typed.length + 1
  const left = cents(total - fixed)
  const each = Math.floor((Math.max(left, 0) / evenCount) * 100) / 100
  const people = names.map((name) => ({ name, amount: shares[name] === '' ? each : Number(shares[name]) || 0 }))
  const mine = cents(total - people.reduce((sum, p) => sum + p.amount, 0))
  return { people, mine }
}

interface SplitFieldsProps {
  total: number
  shares: SplitShares
  onChange: (shares: SplitShares) => void
  people: string[]
}

const SplitFields: React.FC<SplitFieldsProps> = ({ total, shares, onChange, people }) => {
  const { symbol } = useCurrency()
  const names = Object.keys(shares)
  const split = resolveSplit(total, shares)

  const toggle = (name: string) => {
    const next = { ...shares }
    if (name in next) delete next[name]
    else next[name] = ''
    onChange(next)
  }

  return (
    <div className="space-y-3">
      <PersonPicker people={people} selected={names} onToggle={toggle} />
      {names.length > 0 && total > 0 && (
        <ul className="divide-y divide-border rounded-xl border border-border px-3.5 text-sm">
          <li className="flex h-12 items-center justify-between">
            <span className="font-semibold">You</span>
            <span className={`font-bold ${split.mine < 0 ? 'text-error' : ''}`}>{symbol}{fmtAmount(split.mine)}</span>
          </li>
          {split.people.map((person) => (
            <li key={person.name} className="flex h-12 items-center justify-between gap-3">
              <span className="truncate font-semibold">{person.name}</span>
              <span className="flex items-center gap-1 text-muted-foreground">
                owes you {symbol}
                <input
                  type="text"
                  inputMode="decimal"
                  aria-label={`${person.name}'s share`}
                  value={shares[person.name]}
                  placeholder={fmtAmount(person.amount)}
                  onChange={(e) => onChange({ ...shares, [person.name]: e.target.value.replace(/[^\d.]/g, '') })}
                  className="h-9 w-20 rounded-lg bg-grey-x100 px-2.5 text-right font-bold text-foreground placeholder:text-foreground focus:outline-2 focus:outline-primary"
                />
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default SplitFields
