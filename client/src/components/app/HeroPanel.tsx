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
  children?: React.ReactNode
}

/**
 * The solid colored panel at the top of every tracker. The color says which
 * tracker you're in, the number is the answer you opened it for.
 */
const HeroPanel: React.FC<HeroPanelProps> = ({
  tone, label, value, caption, corner, isLoading, className, children,
}) => (
  <section className={cn('rounded-3xl p-5 text-white lg:p-6', TONE[tone], className)}>
    <div className="flex min-h-8 items-center justify-between gap-3">
      <p className="text-sm font-medium text-white/80">{label}</p>
      {corner}
    </div>
    {isLoading ? (
      <div className="mt-2 h-11 w-44 animate-pulse rounded-lg bg-white/15" />
    ) : (
      <p className="mt-0.5 text-[2.75rem] font-extrabold leading-[1.1] tracking-[-0.03em] lg:text-5xl">{value}</p>
    )}
    {caption && !isLoading && <div className="mt-1.5 text-sm text-white/80">{caption}</div>}
    {children}
  </section>
)

/** Figures that sit under the main number, split by hairlines. */
export const HeroStats: React.FC<{ items: { label: string; value: React.ReactNode }[] }> = ({ items }) => (
  <dl className="mt-5 flex divide-x divide-white/20 border-t border-white/20 pt-4">
    {items.map((item) => (
      <div key={item.label} className="min-w-0 flex-1 px-4 first:pl-0 last:pr-0">
        <dt className="text-xs text-white/75">{item.label}</dt>
        <dd className="mt-0.5 truncate text-base font-bold">{item.value}</dd>
      </div>
    ))}
  </dl>
)

export default HeroPanel
