import React from 'react'
import { cn } from '@/lib/utils'

/** Page title row: what screen this is on the left, its actions on the right. */
export const PageHeader: React.FC<{ title: string; children?: React.ReactNode }> = ({ title, children }) => (
  <header className="flex min-h-10 items-center justify-between gap-3">
    <h1 className="text-2xl font-extrabold tracking-tight text-foreground lg:text-[2rem] lg:tracking-[-0.03em]">{title}</h1>
    {children && <div className="flex items-center gap-2">{children}</div>}
  </header>
)

/** Heading above a block, with an optional action beside it. */
export const SectionTitle: React.FC<{ children: React.ReactNode; count?: number; action?: React.ReactNode; className?: string }> = ({
  children, count, action, className,
}) => (
  <div className={cn('mb-2.5 flex min-h-7 items-center lg:min-h-8 justify-between gap-3', className)}>
    <h2 className="text-base font-bold text-foreground">
      {children}
      {count !== undefined && <span className="ml-1.5 font-semibold text-muted-foreground">{count}</span>}
    </h2>
    {action}
  </div>
)

/** The white surface everything sits on. */
export const Panel: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className, ...props }) => (
  <div className={cn('rounded-2xl border border-border bg-card', className)} {...props} />
)

export const EmptyState: React.FC<{
  icon: React.ReactNode
  title: string
  body: string
  action?: React.ReactNode
}> = ({ icon, title, body, action }) => (
  <Panel className="flex flex-col items-center px-6 py-10 text-center">
    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-grey-x100">{icon}</div>
    <h2 className="text-base font-bold text-foreground">{title}</h2>
    <p className="mb-5 mt-1 max-w-xs text-sm text-muted-foreground">{body}</p>
    {action}
  </Panel>
)

/** A filled bar. `color` is a CSS color or token, e.g. var(--primary). */
export const Bar: React.FC<{ pct: number; color: string; className?: string; track?: string }> = ({
  pct, color, className, track = 'bg-grey-x200',
}) => (
  <div className={cn('h-2 overflow-hidden rounded-full', track, className)}>
    <div
      className="animate-grow-x h-full rounded-full transition-[width] duration-500"
      style={{ width: `${Math.max(0, Math.min(pct, 100))}%`, backgroundColor: color }}
    />
  </div>
)

/** Small labelled form field. */
export const Field: React.FC<{ label: string; optional?: boolean; children: React.ReactNode }> = ({ label, optional, children }) => (
  <label className="block">
    <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
      {label}
      {optional && <span className="font-normal"> (optional)</span>}
    </span>
    {children}
  </label>
)

export const FormError: React.FC<{ children?: string }> = ({ children }) =>
  children ? (
    <p role="alert" className="rounded-xl bg-error/10 px-3 py-2.5 text-sm font-medium text-error">{children}</p>
  ) : null
