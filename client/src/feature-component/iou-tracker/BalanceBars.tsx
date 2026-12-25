import React from 'react'
import { useCurrency } from '@/hooks/useCurrency'
import type { PersonBalance } from '@/utils/ious'
import { fmtRound } from '@/utils/money'

const SHOWN = 5

/** Who pulls which way: what you owe to the left, what you're owed to the right. */
const BalanceBars: React.FC<{ people: PersonBalance[] }> = ({ people }) => {
  const { symbol } = useCurrency()
  const open = people.filter((p) => p.net !== 0)
  const shown = [...open].sort((a, b) => Math.abs(b.net) - Math.abs(a.net)).slice(0, SHOWN).sort((a, b) => b.net - a.net)
  const largest = Math.max(...shown.map((p) => Math.abs(p.net)), 1)

  return (
    <figure className="flex h-full flex-col">
      <figcaption className="grid grid-cols-2 text-sm font-semibold">
        <span className="pr-3 text-right">You owe</span>
        <span className="pl-3">Owed to you</span>
      </figcaption>
      <ul className="relative mt-3 flex flex-1 flex-col justify-center gap-2.5 py-1">
        <span aria-hidden className="absolute inset-y-0 left-1/2 w-px bg-white/40" />
        {shown.map((person) => {
          const isOwed = person.net > 0
          // Leaves room at the end of the longest bar for its amount
          const width = `${(Math.abs(person.net) / largest) * 68}%`
          const bar = (
            <span className={`flex h-8 min-w-0 items-center gap-2 ${isOwed ? '' : 'flex-row-reverse'}`}>
              <span
                className={`animate-grow-x h-full shrink-0 ${isOwed ? 'rounded-r-md bg-white' : 'rounded-l-md bg-white/55'}`}
                style={{ width, transformOrigin: isOwed ? 'left' : 'right' }}
              />
              <span className="whitespace-nowrap text-sm font-bold">{symbol}{fmtRound(Math.abs(person.net))}</span>
            </span>
          )
          const name = <span className={`min-w-0 truncate px-3 text-sm text-white/85 ${isOwed ? 'text-right' : ''}`}>{person.name}</span>
          return (
            <li key={person.key} className="grid grid-cols-2 items-center">
              {isOwed ? <>{name}{bar}</> : <>{bar}{name}</>}
            </li>
          )
        })}
      </ul>
      {open.length > SHOWN && <p className="mt-2 text-center text-xs text-white/75">and {open.length - SHOWN} more</p>}
    </figure>
  )
}

export default BalanceBars
