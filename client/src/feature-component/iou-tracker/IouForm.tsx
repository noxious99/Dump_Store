import React, { useState } from 'react'
import moment from 'moment'
import { ChevronDown } from 'lucide-react'
import Segmented from '@/components/app/Segmented'
import { Field } from '@/components/app/bits'
import { fieldClass, textButton } from '@/components/app/styles'
import AmountLayout from '@/feature-component/add/AmountLayout'
import DateField, { pastPresets } from '@/feature-component/add/DateField'
import PersonPicker from '@/feature-component/add/PersonPicker'
import { useCurrency } from '@/hooks/useCurrency'
import { evaluateAmount } from '@/utils/amount'
import { errorMessage } from '@/utils/apiError'
import { DAY_FORMAT, dayKey, todayKey } from '@/utils/dates'
import type { Iou, IouPayload, IouType } from '@/types/iou'

interface IouFormProps {
  /** When provided, the form edits this IOU; otherwise it creates a new one. */
  iou?: Iou | null
  /** Names used before, for one-tap picking. */
  people: string[]
  /** Throws on failure so the form stays put. */
  onSubmit: (payload: IouPayload) => Promise<void>
}

const DIRECTIONS: { value: IouType; label: string }[] = [
  { value: 'lent', label: 'I lent' },
  { value: 'borrowed', label: 'I borrowed' },
]

const IouForm: React.FC<IouFormProps> = ({ iou, people, onSubmit }) => {
  const { currency } = useCurrency()
  const [type, setType] = useState<IouType>(iou?.type ?? 'lent')
  const [amount, setAmount] = useState(iou ? String(iou.amount) : '')
  const [name, setName] = useState(iou?.counterpartyName ?? '')
  const [phone, setPhone] = useState(iou?.counterpartyPhone ?? '')
  const [note, setNote] = useState(iou?.note ?? '')
  const [date, setDate] = useState(iou ? dayKey(iou.transactionDate) : todayKey())
  const [paybackDate, setPaybackDate] = useState(iou?.expectedPaybackDate ? dayKey(iou.expectedPaybackDate) : '')
  const [showMore, setShowMore] = useState(Boolean(iou))
  const [error, setError] = useState('')
  const [isBusy, setIsBusy] = useState(false)

  const isLent = type === 'lent'
  const inDays = (n: number) => moment().add(n, 'days').format(DAY_FORMAT)

  const handleSubmit = async () => {
    setError('')
    const total = evaluateAmount(amount) ?? 0
    if (total <= 0) return setError('Enter an amount first')
    if (!name) return setError(isLent ? 'Who did you lend it to?' : 'Who did you borrow it from?')
    setIsBusy(true)
    try {
      await onSubmit({
        counterpartyName: name,
        // Sent even when empty on edit, so clearing a field sticks
        counterpartyPhone: phone.trim() || (iou ? '' : undefined),
        type,
        amount: total,
        currency,
        transactionDate: date,
        expectedPaybackDate: paybackDate || null,
        note: note.trim() || (iou ? '' : undefined),
      })
    } catch (err) {
      setError(errorMessage(err, "Couldn't save the IOU"))
    } finally {
      setIsBusy(false)
    }
  }

  return (
    <AmountLayout
      top={<Segmented label="Direction" options={DIRECTIONS} value={type} onChange={setType} />}
      value={amount}
      onChange={(value) => {
        setAmount(value)
        setError('')
      }}
      amountLabel={isLent ? 'Amount you lent' : 'Amount you borrowed'}
      submitLabel={iou ? 'Save changes' : 'Add IOU'}
      onSubmit={handleSubmit}
      isBusy={isBusy}
      error={error}
      autoFocus={!iou}
    >
      <div className="space-y-4">
        <div>
          <p className="mb-1.5 text-xs font-semibold text-muted-foreground">{isLent ? 'To' : 'From'}</p>
          <PersonPicker
            people={people}
            selected={name ? [name] : []}
            onToggle={(picked) => {
              setName((current) => (current === picked ? '' : picked))
              setError('')
            }}
          />
        </div>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="What was it for?"
          aria-label="Note"
          className={fieldClass}
        />
        <div>
          <p className="mb-1.5 text-xs font-semibold text-muted-foreground">Payback by</p>
          <DateField
            label="Payback by"
            value={paybackDate}
            onChange={setPaybackDate}
            presets={[
              { label: 'No date', value: '' },
              { label: '1 week', value: inDays(7) },
              { label: '1 month', value: inDays(30) },
            ]}
          />
        </div>
        {showMore ? (
          <>
            <div>
              <p className="mb-1.5 text-xs font-semibold text-muted-foreground">{isLent ? 'Lent on' : 'Borrowed on'}</p>
              <DateField label="Date" value={date} onChange={setDate} presets={pastPresets()} max={todayKey()} />
            </div>
            <Field label="Phone" optional>
              <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="For reminders" className={fieldClass} />
            </Field>
          </>
        ) : (
          <button type="button" onClick={() => setShowMore(true)} className={textButton}>
            Date and phone
            <ChevronDown className="h-4 w-4" />
          </button>
        )}
      </div>
    </AmountLayout>
  )
}

export default IouForm
