import React, { useState } from 'react'
import moment from 'moment'
import AppSheet from '@/components/app/AppSheet'
import { chip } from '@/components/app/styles'
import AmountLayout from '@/feature-component/add/AmountLayout'
import { useCurrency } from '@/hooks/useCurrency'
import { evaluateAmount } from '@/utils/amount'
import { fmtRound } from '@/utils/money'

interface BudgetSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 0 when there's no budget yet. */
  budget: number
  spent: number
  income: number
  lastBudget?: number
  onSave: (amount: number) => Promise<boolean>
}

const BudgetBody: React.FC<Omit<BudgetSheetProps, 'open'>> = ({ onOpenChange, budget, spent, income, lastBudget, onSave }) => {
  const { symbol } = useCurrency()
  const [amount, setAmount] = useState(budget ? String(budget) : '')
  const [error, setError] = useState('')
  const [isBusy, setIsBusy] = useState(false)
  const total = evaluateAmount(amount) ?? 0

  // Starting points taken from the user's own numbers
  const presets = [
    { label: 'Last month', value: lastBudget ?? 0 },
    { label: '80% of income', value: Math.round((income * 0.8) / 100) * 100 },
  ].filter((p) => p.value > 0 && p.value !== budget)

  const handleSubmit = async () => {
    if (total <= 0) return setError('Enter an amount first')
    setIsBusy(true)
    const isSaved = await onSave(total)
    setIsBusy(false)
    if (isSaved) onOpenChange(false)
  }

  return (
    <AmountLayout
      value={amount}
      onChange={(value) => {
        setAmount(value)
        setError('')
      }}
      amountLabel="Monthly budget"
      submitLabel="Save budget"
      onSubmit={handleSubmit}
      isBusy={isBusy}
      error={error}
    >
      <p className="text-center text-sm text-muted-foreground">
        {total > 0
          ? `About ${symbol}${fmtRound(total / moment().daysInMonth())} a day`
          : 'What you plan to spend this month, bills included'}
        {spent > 0 && `. You've spent ${symbol}${fmtRound(spent)} so far.`}
      </p>
      {presets.length > 0 && (
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          {presets.map((preset) => (
            <button key={preset.label} type="button" onClick={() => setAmount(String(preset.value))} className={chip(total === preset.value)}>
              <span className="font-medium text-muted-foreground">{preset.label}</span>
              {symbol}{fmtRound(preset.value)}
            </button>
          ))}
        </div>
      )}
    </AmountLayout>
  )
}

const BudgetSheet: React.FC<BudgetSheetProps> = ({ open, ...props }) => (
  <AppSheet open={open} onOpenChange={props.onOpenChange} title="Monthly budget" bare>
    <BudgetBody {...props} />
  </AppSheet>
)

export default BudgetSheet
