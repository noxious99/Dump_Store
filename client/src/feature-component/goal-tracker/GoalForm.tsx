import React, { useState } from 'react'
import moment from 'moment'
import { Loader2, Plus, X } from 'lucide-react'
import Segmented from '@/components/app/Segmented'
import { Field, FormError } from '@/components/app/bits'
import { fieldClass, primaryButton } from '@/components/app/styles'
import DateField from '@/feature-component/add/DateField'
import { useCurrency } from '@/hooks/useCurrency'
import { DAY_FORMAT } from '@/utils/dates'
import { errorMessage } from '@/utils/apiError'
import { fmtRound } from '@/utils/money'
import type { Goal, GoalKind, GoalPayload } from '@/types/goal'

interface GoalFormProps {
  /** When provided, the form edits this goal; otherwise it creates a new one. */
  goal?: Goal | null
  /** Throws on failure so the form stays put. */
  onSubmit: (payload: GoalPayload) => Promise<void>
}

const KINDS: { value: GoalKind; label: string }[] = [
  { value: 'save', label: 'Save money' },
  { value: 'do', label: 'Get something done' },
]

const digits = (value: string) => value.replace(/[^\d.]/g, '')

const MoneyInput: React.FC<{ value: string; onChange: (value: string) => void; label: string }> = ({ value, onChange, label }) => {
  const { symbol } = useCurrency()
  return (
    <span className="relative block">
      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground">{symbol}</span>
      <input
        type="text"
        inputMode="decimal"
        aria-label={label}
        value={value}
        onChange={(e) => onChange(digits(e.target.value))}
        placeholder="0"
        className={`${fieldClass} pl-9 font-semibold`}
      />
    </span>
  )
}

const GoalForm: React.FC<GoalFormProps> = ({ goal, onSubmit }) => {
  const { symbol } = useCurrency()
  const [kind, setKind] = useState<GoalKind>(goal?.kind ?? 'save')
  const [title, setTitle] = useState(goal?.title ?? '')
  const [target, setTarget] = useState(goal?.targetAmount ? String(goal.targetAmount) : '')
  const [starting, setStarting] = useState('')
  const [targetDate, setTargetDate] = useState(goal?.targetDate ? moment.utc(goal.targetDate).format(DAY_FORMAT) : '')
  const [steps, setSteps] = useState<string[]>([])
  const [step, setStep] = useState('')
  const [error, setError] = useState('')
  const [isBusy, setIsBusy] = useState(false)

  const isSaving = kind === 'save'
  const inMonths = (n: number) => moment().add(n, 'months').format(DAY_FORMAT)

  const addStep = () => {
    const next = step.trim()
    if (next) setSteps((list) => [...list, next])
    setStep('')
  }

  // What the plan costs each month, while there's still time to change it
  const already = goal ? goal.progress.saved : Number(starting) || 0
  const left = (Number(target) || 0) - already
  const months = targetDate ? Math.max(moment(targetDate).diff(moment(), 'months', true), 1) : 0
  const monthly = isSaving && left > 0 && months ? left / months : 0

  const handleSubmit = async () => {
    setError('')
    if (!title.trim()) return setError('Give your goal a name')
    if (isSaving && !(Number(target) > 0)) return setError('How much do you want to save?')
    const payload: GoalPayload = {
      title: title.trim(),
      targetDate: targetDate || null,
      ...(isSaving ? { targetAmount: Number(target) } : {}),
    }
    if (!goal) {
      payload.kind = kind
      if (isSaving && Number(starting) > 0) payload.startingAmount = Number(starting)
      if (!isSaving) payload.steps = step.trim() ? [...steps, step.trim()] : steps
    }
    setIsBusy(true)
    try {
      await onSubmit(payload)
    } catch (err) {
      setError(errorMessage(err, "Couldn't save the goal"))
    } finally {
      setIsBusy(false)
    }
  }

  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(e) => {
        e.preventDefault()
        void handleSubmit()
      }}
    >
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 pb-2 pt-1">
        {!goal && <Segmented label="Kind of goal" options={KINDS} value={kind} onChange={setKind} />}

        <Field label={isSaving ? 'What are you saving for?' : 'What do you want to get done?'}>
          <input
            type="text"
            value={title}
            maxLength={80}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={isSaving ? 'New laptop' : 'Run a half marathon'}
            className={fieldClass}
          />
        </Field>

        {isSaving && (
          <div className={goal ? '' : 'grid grid-cols-2 gap-3'}>
            <Field label="Target">
              <MoneyInput label="Target amount" value={target} onChange={setTarget} />
            </Field>
            {!goal && (
              <Field label="Saved so far" optional>
                <MoneyInput label="Saved so far" value={starting} onChange={setStarting} />
              </Field>
            )}
          </div>
        )}

        {!isSaving && !goal && (
          <div>
            <p className="mb-1.5 text-xs font-semibold text-muted-foreground">
              Steps to get there<span className="font-normal"> (optional)</span>
            </p>
            {steps.length > 0 && (
              <ol className="mb-2 divide-y divide-border rounded-xl border border-border px-3.5">
                {steps.map((item, i) => (
                  <li key={`${item}-${i}`} className="flex h-11 items-center justify-between gap-2 text-sm">
                    <span className="truncate">{item}</span>
                    <button
                      type="button"
                      aria-label={`Remove ${item}`}
                      onClick={() => setSteps((list) => list.filter((_, index) => index !== i))}
                      className="-mr-2 flex h-9 w-9 shrink-0 items-center justify-center text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ol>
            )}
            <div className="flex gap-2">
              <input
                type="text"
                value={step}
                maxLength={120}
                onChange={(e) => setStep(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter') return
                  e.preventDefault()
                  addStep()
                }}
                placeholder={steps.length ? 'Next step' : 'First step'}
                aria-label="Step"
                className={fieldClass}
              />
              <button
                type="button"
                onClick={addStep}
                aria-label="Add step"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-grey-x100 text-foreground hover:bg-grey-x200"
              >
                <Plus className="h-5 w-5" />
              </button>
            </div>
          </div>
        )}

        <div>
          <p className="mb-1.5 text-xs font-semibold text-muted-foreground">By when?</p>
          <DateField
            label="Target date"
            value={targetDate}
            onChange={setTargetDate}
            min={moment().add(1, 'day').format(DAY_FORMAT)}
            presets={[
              { label: 'No date', value: '' },
              { label: '3 months', value: inMonths(3) },
              { label: '6 months', value: inMonths(6) },
              { label: '1 year', value: inMonths(12) },
            ]}
          />
        </div>

        {monthly > 0 && (
          <p className="rounded-xl bg-grey-x100 px-3.5 py-3 text-sm">
            That's <span className="font-bold">{symbol}{fmtRound(Math.ceil(monthly))} a month</span> to get there in time.
          </p>
        )}
      </div>
      <div className="shrink-0 space-y-2.5 px-5 pt-3">
        <FormError>{error}</FormError>
        <button type="submit" disabled={isBusy} className={`${primaryButton} w-full`}>
          {isBusy && <Loader2 className="h-4 w-4 animate-spin" />}
          {goal ? 'Save changes' : 'Create goal'}
        </button>
      </div>
    </form>
  )
}

export default GoalForm
