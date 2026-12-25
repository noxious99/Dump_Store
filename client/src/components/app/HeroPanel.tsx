import React from 'react'
import { cn } from '@/lib/utils'

export type HeroTone = 'money' | 'goals' | 'iou'

const TONE: Record<HeroTone, string> = {
  money: 'bg-panel-money',
  goals: 'bg-panel-goals',
  iou: 'bg-panel-iou',
}

interface HeroPanelProps {
  tone: HeroTone
  /** What the number is, in plain words. */
  label: string
  /** The one number this screen is about. */
  value: React.ReactNode
  /** One line of context under the number. */
  caption?: React.ReactNode
  /** Top right corner: a small control or status. */
  corner?: React.ReactNode
  isLoading?: boolean
  className?: string
  /** A picture of the number, beside it. Only where there's room: lg and up. */
  aside?: React.ReactNode
  children?: React.ReactNode
}

/**
 * The solid colored panel at the top of every tracker. The color says which
 * tracker you're in, the number is the answer you opened it for.
 */
const HeroPanel: React.FC<HeroPanelProps> = ({
  tone, label, value, caption, corner, isLoading, className, aside, children,
}) => (
  <section
    className={cn(
      'flex flex-col rounded-3xl p-5 text-white lg:p-7',
      aside && 'lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-12',
      TONE[tone],
      className
    )}
  >
    <div className="flex min-w-0 flex-1 flex-col">
    <div className="flex min-h-8 items-center justify-between gap-3">
      <p className="text-sm font-medium text-white/80">{label}</p>
      {corner}
    </div>
    {isLoading ? (
      <div className="mt-2 h-11 w-44 animate-pulse rounded-lg bg-white/15" />
    ) : (
      <p className="mt-0.5 text-[2.75rem] font-extrabold leading-[1.1] tracking-[-0.03em] lg:text-6xl lg:tracking-[-0.04em]">{value}</p>
    )}
    {caption && !isLoading && <div className="mt-1.5 text-sm text-white/80">{caption}</div>}
    {children}
    </div>
    {aside && <div className="hidden min-w-0 lg:block">{aside}</div>}
  </section>
)

/** Figures that sit under the main number, split by hairlines. */
export const HeroStats: React.FC<{ items: { label: string; value: React.ReactNode }[] }> = ({ items }) => (
  // The gap is padding, so a tall panel can push the figures to its bottom edge
  <div className="mt-auto pt-5">
    <dl className="flex divide-x divide-white/20 border-t border-white/20 pt-4">
      {items.map((item) => (
        <div key={item.label} className="min-w-0 flex-1 px-4 first:pl-0 last:pr-0">
          <dt className="text-xs text-white/75">{item.label}</dt>
          <dd className="mt-0.5 truncate text-base font-bold lg:text-lg">{item.value}</dd>
        </div>
      ))}
    </dl>
  </div>
)

export default HeroPanel
