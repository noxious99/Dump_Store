import React from 'react'
import { Link } from 'react-router-dom'
import { Panel } from '@/components/app/bits'
import { CategoryIcon, type CategoryIconName } from '@/components/CategoryIcon'

interface SummaryCardProps {
  icon: CategoryIconName
  title: string
  status?: { text: string; tone: 'quiet' | 'warn' | 'bad' }
  to: string
  linkLabel: string
  tone: 'primary' | 'accent' | 'secondary'
  isLoading: boolean
  children: React.ReactNode
}

const TONE = {
  primary: { box: 'bg-primary/10', link: 'bg-primary/10 text-primary hover:bg-primary/15' },
  accent: { box: 'bg-accent/10', link: 'bg-accent/10 text-accent hover:bg-accent/15' },
  secondary: { box: 'bg-secondary/10', link: 'bg-secondary/10 text-secondary hover:bg-secondary/15' },
}

const STATUS = {
  quiet: 'text-muted-foreground',
  warn: 'rounded-full bg-warning/10 px-2.5 py-1 text-warning',
  bad: 'rounded-full bg-error/10 px-2.5 py-1 text-error',
}

/** The frame all three trackers share on Home, so none outranks the others. */
const SummaryCard: React.FC<SummaryCardProps> = ({ icon, title, status, to, linkLabel, tone, isLoading, children }) => (
  <Panel className="flex h-full flex-col p-4">
    <div className="mb-3 flex items-center justify-between gap-2">
      <span className="flex items-center gap-2.5">
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${TONE[tone].box}`}>
          <CategoryIcon name={icon} size={20} />
        </span>
        <span className="text-base font-bold">{title}</span>
      </span>
      {status && !isLoading && <span className={`text-xs font-semibold ${STATUS[status.tone]}`}>{status.text}</span>}
    </div>
    {isLoading ? (
      <div aria-busy className="space-y-3">
        <div className="skeleton h-8 w-40 rounded-lg" />
        <div className="skeleton h-2 rounded-full" />
        <div className="skeleton h-12 rounded-xl" />
      </div>
    ) : children}
    <div className="mt-auto pt-4">
      <Link to={to} className={`flex h-11 items-center justify-center rounded-xl text-sm font-bold transition-colors ${TONE[tone].link}`}>
        {linkLabel}
      </Link>
    </div>
  </Panel>
)

export default SummaryCard
