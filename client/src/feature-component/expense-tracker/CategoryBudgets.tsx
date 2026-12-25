import React, { useState } from 'react'
import { Plus } from 'lucide-react'
import AppSheet from '@/components/app/AppSheet'
import { Bar, Panel, SectionTitle } from '@/components/app/bits'
import { chip, textButton } from '@/components/app/styles'
import { CategoryIcon } from '@/components/CategoryIcon'
import AmountLayout from '@/feature-component/add/AmountLayout'
import { useCurrency } from '@/hooks/useCurrency'
import { evaluateAmount } from '@/utils/amount'
import { fmtRound } from '@/utils/money'
import type { BudgetAllocation, CategoryOption } from '@/types/expenseTracker'

interface CategoryBudgetsProps {
  budget: number
  allocations: BudgetAllocation[]
  categories: CategoryOption[]
  /** Past months can be read but not re-planned. */
  readOnly: boolean
  onSave: (categoryId: string, amount: number) => Promise<boolean>
}

const COLLAPSED = 3

/** What's being set: a known category's limit, or a new one ('' = not picked). */
type Editing = { categoryId: string; allocation?: BudgetAllocation } | null

const limitOf = (a: BudgetAllocation) => (a.isVirtual ? 0 : a.allocatedAmount)
const usedShare = (a: BudgetAllocation) => (limitOf(a) > 0 ? a.spent / limitOf(a) : -1)

const AllocationForm: React.FC<{
  editing: NonNullable<Editing>
  available: CategoryOption[]
  unplanned: number
  onSave: (categoryId: string, amount: number) => Promise<boolean>
  onDone: () => void
}> = ({ editing, available, unplanned, onSave, onDone }) => {
  const { symbol } = useCurrency()
  const { allocation } = editing
  const current = allocation ? limitOf(allocation) : 0
  const [categoryId, setCategoryId] = useState(editing.categoryId)
  const [amount, setAmount] = useState(current ? String(current) : '')
  const [error, setError] = useState('')
  const [isBusy, setIsBusy] = useState(false)

  const handleSubmit = async () => {
    const total = evaluateAmount(amount) ?? 0
    if (!categoryId) return setError('Pick a category')
    if (total <= 0) return setError('Enter an amount first')
    setIsBusy(true)
    const isSaved = await onSave(categoryId, total)
    setIsBusy(false)
    if (isSaved) onDone()
  }

  return (
    <AmountLayout
      value={amount}
      onChange={(value) => {
        setAmount(value)
        setError('')
      }}
      amountLabel="Category budget"
      submitLabel="Save"
      onSubmit={handleSubmit}
      isBusy={isBusy}
      error={error}
    >
      <p className="text-center text-sm text-muted-foreground">
        {allocation && allocation.spent > 0 && `${symbol}${fmtRound(allocation.spent)} spent so far. `}
        {symbol}{fmtRound(Math.max(unplanned + current, 0))} of your budget is free to plan
      </p>
      {!allocation && (
        <div className="mt-4 flex flex-wrap gap-2">
          {available.map((category) => (
            <button
              key={category._id}
              type="button"
              aria-pressed={category._id === categoryId}
              onClick={() => {
                setCategoryId(category._id)
                setError('')
              }}
              className={`${chip(category._id === categoryId)} capitalize`}
            >
              <CategoryIcon name={category.name} size={16} />
              {category.name}
            </button>
          ))}
        </div>
      )}
    </AmountLayout>
  )
}

const CategoryBudgets: React.FC<CategoryBudgetsProps> = ({ budget, allocations, categories, readOnly, onSave }) => {
  const { symbol } = useCurrency()
  const [showAll, setShowAll] = useState(false)
  const [editing, setEditing] = useState<Editing>(null)

  // Closest to the limit first, then spending that has no limit
  const sorted = [...allocations].sort((a, b) => usedShare(b) - usedShare(a) || b.spent - a.spent)
  const visible = showAll ? sorted : sorted.slice(0, COLLAPSED)
  const unplanned = budget - allocations.reduce((sum, a) => sum + limitOf(a), 0)
  // Categories with spending but no limit are the ones most worth limiting
  const taken = new Set(allocations.filter((a) => limitOf(a) > 0).map((a) => a.categoryId))
  const available = categories.filter((c) => !taken.has(c._id))

  if (readOnly && allocations.length === 0) return null

  return (
    <section>
      <SectionTitle
        action={
          !readOnly && available.length > 0 && (
            <button type="button" onClick={() => setEditing({ categoryId: '' })} className={textButton}>
              <Plus className="h-4 w-4" />
              Add
            </button>
          )
        }
      >
        Category budgets
      </SectionTitle>
      <Panel className="divide-y divide-border">
        {sorted.length === 0 && (
          <p className="px-4 py-5 text-sm text-muted-foreground">
            Set limits for things like food or travel to see which one is running out.
          </p>
        )}
        {visible.map((allocation) => {
          const limit = limitOf(allocation)
          const isOver = limit > 0 && allocation.spent > limit
          return (
            <button
              key={allocation.categoryId}
              type="button"
              disabled={readOnly}
              onClick={() => setEditing({ categoryId: allocation.categoryId, allocation })}
              className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors enabled:hover:bg-grey-x100"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-grey-x100">
                <CategoryIcon name={allocation.categoryName} size={20} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="truncate font-semibold capitalize">{allocation.categoryName}</span>
                  <span className={`shrink-0 font-semibold ${isOver ? 'text-error' : ''}`}>
                    {limit === 0
                      ? `${symbol}${fmtRound(allocation.spent)} spent`
                      : isOver
                        ? `${symbol}${fmtRound(allocation.spent - limit)} over`
                        : `${symbol}${fmtRound(limit - allocation.spent)} left`}
                  </span>
                </span>
                {limit > 0 ? (
                  <>
                    <Bar
                      pct={(allocation.spent / limit) * 100}
                      color={isOver ? 'var(--error)' : 'var(--primary)'}
                      className="mt-1.5 h-1.5"
                    />
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {symbol}{fmtRound(allocation.spent)} of {symbol}{fmtRound(limit)}
                    </span>
                  </>
                ) : (
                  <span className="block text-xs text-muted-foreground">No limit set</span>
                )}
              </span>
            </button>
          )
        })}
        {sorted.length > COLLAPSED && (
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            className="h-11 w-full text-sm font-semibold text-primary hover:bg-grey-x100"
          >
            {showAll ? 'Show less' : `Show all ${sorted.length}`}
          </button>
        )}
      </Panel>

      <AppSheet
        open={Boolean(editing)}
        onOpenChange={(open) => !open && setEditing(null)}
        title={editing?.allocation ? `${editing.allocation.categoryName[0].toUpperCase()}${editing.allocation.categoryName.slice(1)} budget` : 'New category budget'}
        bare
      >
        {editing && (
          <AllocationForm editing={editing} available={available} unplanned={unplanned} onSave={onSave} onDone={() => setEditing(null)} />
        )}
      </AppSheet>
    </section>
  )
}

export default CategoryBudgets
