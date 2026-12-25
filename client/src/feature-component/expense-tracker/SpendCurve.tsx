import React, { useState } from 'react'
import moment from 'moment'
import { useCurrency } from '@/hooks/useCurrency'
import { fmtRound } from '@/utils/money'

interface SpendCurveProps {
  /** Spending per day, index 0 = the 1st. */
  days: number[]
  budget: number
  month: moment.Moment
}

// The drawing stretches to fit, so strokes are set not to scale with it
const W = 1000
const H = 300

/** The month's spending adding up, next to an even walk to the budget. */
const SpendCurve: React.FC<SpendCurveProps> = ({ days, budget, month }) => {
  const { symbol } = useCurrency()
  const [hovered, setHovered] = useState<number | null>(null)
  const money = (n: number) => `${symbol}${fmtRound(n)}`

  const lastDay = month.isSame(moment(), 'month') ? moment().date() : days.length
  let running = 0
  // From 0 at the start of the 1st to the total at the end of each day
  const totals = [0, ...days.slice(0, lastDay).map((amount) => (running += amount))]
  const top = Math.max(budget, running, 1) * 1.08
  const x = (day: number) => (day / days.length) * W
  const y = (amount: number) => H - (amount / top) * H

  const line = totals.map((total, day) => `${x(day)},${y(total)}`).join(' ')
  const day = hovered ?? lastDay
  const total = totals[day]
  const planned = budget > 0 ? (budget / days.length) * day : 0
  const left = (day / days.length) * 100
  const gap = planned - total

  return (
    <figure className="flex h-full min-h-56 flex-col">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 text-sm">
        <span>
          <span className="font-semibold">By {month.clone().date(day).format('D MMMM')}</span>
          <span className="text-white/80"> {money(total)} spent</span>
        </span>
        {budget > 0 && (
          <span className="text-white/80">
            {Math.round(gap) === 0 ? 'Right on plan' : `${money(Math.abs(gap))} ${gap > 0 ? 'below' : 'above'} an even pace`}
          </span>
        )}
      </figcaption>
      <div
        role="img"
        aria-label={`Spending adding up through ${month.format('MMMM')}: ${money(running)}${budget > 0 ? ` of ${money(budget)}` : ''}`}
        className="relative mt-7 min-h-36 flex-1 cursor-crosshair"
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect()
          const at = Math.round(((e.clientX - box.left) / box.width) * days.length)
          setHovered(Math.max(1, Math.min(at, lastDay)))
        }}
        onPointerLeave={() => setHovered(null)}
      >
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
          <line x1="0" x2={W} y1={H} y2={H} stroke="white" strokeOpacity="0.25" vectorEffect="non-scaling-stroke" />
          {budget > 0 && (
            <line x1="0" y1={H} x2={W} y2={y(budget)} stroke="white" strokeOpacity="0.6" strokeWidth="1.5" strokeDasharray="5 5" vectorEffect="non-scaling-stroke" />
          )}
          <polygon points={`0,${H} ${line} ${x(lastDay)},${H}`} fill="white" fillOpacity="0.14" />
          <polyline points={line} fill="none" stroke="white" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        {budget > 0 && (
          <span className="absolute right-0 -translate-y-full pb-1.5 text-xs text-white/80" style={{ top: `${(y(budget) / H) * 100}%` }}>
            Budget {money(budget)}
          </span>
        )}
        {hovered !== null && <span className="absolute inset-y-0 w-px bg-white/50" style={{ left: `${left}%` }} />}
        <span
          className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white ring-4 ring-panel-money"
          style={{ left: `${left}%`, top: `${(y(total) / H) * 100}%` }}
        />
      </div>
      <div aria-hidden className="mt-2 flex justify-between text-xs text-white/75">
        <span>1 {month.format('MMM')}</span>
        <span>{days.length} {month.format('MMM')}</span>
      </div>
    </figure>
  )
}

export default SpendCurve
