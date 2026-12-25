import React, { useState } from 'react'
import AppSheet from '@/components/app/AppSheet'
import Segmented from '@/components/app/Segmented'
import { chip, fieldClass } from '@/components/app/styles'
import AmountLayout from '@/feature-component/add/AmountLayout'
import { useCurrency } from '@/hooks/useCurrency'
import { evaluateAmount } from '@/utils/amount'
import { fmtAmount, fmtRound } from '@/utils/money'
import type { Goal } from '@/types/goal'

type Direction = 'in' | 'out'

interface AddMoneyProps {
  goal: Goal
  onSave: (goal: Goal, amount: number, note?: string) => Promise<boolean>
  onDone: () => void
}

const AddMoneyBody: React.FC<AddMoneyProps> = ({ goal, onSave, onDone }) => {
  const { symbol } = useCurrency()
  const [direction, setDirection] = useState<Direction>('in')
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [isBusy, setIsBusy] = useState(false)

  const { remaining, monthlyNeeded, saved } = goal.progress
  const isIn = direction === 'in'

  // What this goal actually needs, then the amount used last time
  const last = goal.contributions.find((c) => c.amount > 0)?.amount
  const presets = (
    isIn
      ? [
          { label: 'This month', value: monthlyNeeded },
          { label: 'Same as last', value: last },
          { label: 'All that is left', value: remaining },
        ]
      : [{ label: 'Everything', value: saved }]
  ).filter((p, i, list): p is { label: string; value: number } =>
    Boolean(p.value) && list.findIndex((other) => other.value === p.value) === i
  )

  const handleSubmit = async () => {
    const total = evaluateAmount(amount) ?? 0
    if (total <= 0) return setError('Enter an amount first')
    if (!isIn && total > saved) return setError(`There's only ${symbol}${fmtAmount(saved)} saved`)
    setIsBusy(true)
    const isSaved = await onSave(goal, isIn ? total : -total, note.trim() || undefined)
    setIsBusy(false)
    if (isSaved) onDone()
  }

  return (
    <AmountLayout
      top={
        saved > 0 && (
          <Segmented<Direction>
            label="Direction"
            options={[{ value: 'in', label: 'Add' }, { value: 'out', label: 'Take out' }]}
            value={direction}
            onChange={setDirection}
          />
        )
      }
      value={amount}
      onChange={(value) => {
        setAmount(value)
        setError('')
      }}
      amountLabel={isIn ? 'Amount to add' : 'Amount to take out'}
      submitLabel={isIn ? 'Add money' : 'Take out'}
      onSubmit={handleSubmit}
      isBusy={isBusy}
      error={error}
    >
      <div className="space-y-3.5">
        <div className="flex flex-wrap justify-center gap-2">
          {presets.map((preset) => (
            <button key={preset.label} type="button" onClick={() => setAmount(String(preset.value))} className={chip(amount === String(preset.value))}>
              <span className="font-medium text-muted-foreground">{preset.label}</span>
              {symbol}{fmtRound(preset.value)}
            </button>
          ))}
        </div>
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note" aria-label="Note" className={fieldClass} />
      </div>
    </AmountLayout>
  )
}

const AddMoneySheet: React.FC<Omit<AddMoneyProps, 'goal' | 'onDone'> & { goal: Goal | null; onClose: () => void }> = ({
  goal, onClose, onSave,
}) => (
  <AppSheet open={Boolean(goal)} onOpenChange={(open) => !open && onClose()} title={goal?.title ?? ''} bare>
    {goal && <AddMoneyBody goal={goal} onSave={onSave} onDone={onClose} />}
  </AppSheet>
)

export default AddMoneySheet
