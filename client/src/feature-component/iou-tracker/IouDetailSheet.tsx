import React, { useState } from 'react'
import { Ban, MessageCircle, Pencil, Trash2 } from 'lucide-react'
import AppSheet from '@/components/app/AppSheet'
import ConfirmBox from '@/components/app/ConfirmBox'
import { Bar } from '@/components/app/bits'
import { chip, primaryButton, quietButton } from '@/components/app/styles'
import AmountLayout from '@/feature-component/add/AmountLayout'
import DateField, { pastPresets } from '@/feature-component/add/DateField'
import { useCurrency } from '@/hooks/useCurrency'
import type { IouActions } from '@/hooks/useIous'
import { evaluateAmount } from '@/utils/amount'
import { shortDate, todayKey } from '@/utils/dates'
import { iouDueLine, isOpenIou, remainingOf, reminderText, whatsappNumber } from '@/utils/ious'
import { fmtAmount } from '@/utils/money'
import { sendReminder } from '@/utils/sendReminder'
import type { Iou } from '@/types/iou'
import CashFlowToggle from './CashFlowToggle'

interface IouDetailSheetProps {
  iou: Iou | null
  onClose: () => void
  onEdit: () => void
  actions: IouActions
}

type Mode = 'view' | 'pay' | 'write-off' | 'delete'

const PaymentForm: React.FC<{ iou: Iou; actions: IouActions; onDone: () => void }> = ({ iou, actions, onDone }) => {
  const { symbol } = useCurrency()
  const remaining = remainingOf(iou)
  const isLent = iou.type === 'lent'
  const [amount, setAmount] = useState(String(remaining))
  const [paidOn, setPaidOn] = useState(todayKey)
  // Usually money really moved, so logging it is the default
  const [recordCashFlow, setRecordCashFlow] = useState(true)
  const [error, setError] = useState('')
  const [isBusy, setIsBusy] = useState(false)

  const total = evaluateAmount(amount) ?? 0
  const half = Math.round((remaining / 2) * 100) / 100

  const handleSubmit = async () => {
    if (total <= 0) return setError('Enter an amount first')
    if (total > remaining) return setError(`Only ${symbol}${fmtAmount(remaining)} is left on this`)
    setIsBusy(true)
    const isSaved = await actions.settle(iou, { paidAmount: total < remaining ? total : undefined, paidOn, recordCashFlow })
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
      amountLabel={isLent ? 'Amount they paid back' : 'Amount you repaid'}
      submitLabel={total >= remaining ? 'Settle in full' : 'Record payment'}
      onSubmit={handleSubmit}
      isBusy={isBusy}
      error={error}
    >
      <div className="space-y-4">
        <div className="flex justify-center gap-2">
          {[{ label: 'All of it', value: remaining }, { label: 'Half', value: half }].map((p) => (
            <button key={p.label} type="button" onClick={() => setAmount(String(p.value))} className={chip(total === p.value)}>{p.label}</button>
          ))}
        </div>
        <DateField label="Paid on" value={paidOn} onChange={setPaidOn} presets={pastPresets()} max={todayKey()} />
        <CashFlowToggle checked={recordCashFlow} onChange={setRecordCashFlow} label={isLent ? 'Also add it to my income' : 'Also add it to my expenses'} />
      </div>
    </AmountLayout>
  )
}

const DetailBody: React.FC<IouDetailSheetProps & { iou: Iou }> = ({ iou, onClose, onEdit, actions }) => {
  const { symbol, currency } = useCurrency()
  const [mode, setMode] = useState<Mode>('view')
  const isLent = iou.type === 'lent'
  const isOpen = isOpenIou(iou)
  const remaining = remainingOf(iou)
  const payments = [...(iou.payments ?? [])].reverse()

  if (mode === 'pay') return <PaymentForm iou={iou} actions={actions} onDone={onClose} />

  if (mode === 'write-off' || mode === 'delete') {
    const isDelete = mode === 'delete'
    return (
      <div className="px-5 pt-1">
        <ConfirmBox
          title={isDelete ? 'Delete this IOU?' : 'Write this off?'}
          body={
            isDelete
              ? "It disappears from your history. This can't be undone."
              : `It stops counting toward what ${isLent ? "you're owed" : 'you owe'} and stays in your history.`
          }
          confirmLabel={isDelete ? 'Delete IOU' : 'Write off'}
          isDanger={isDelete}
          onCancel={() => setMode('view')}
          onConfirm={async () => {
            if (await (isDelete ? actions.deleteIou(iou) : actions.writeOff(iou))) onClose()
          }}
        />
      </div>
    )
  }

  const facts = [
    { label: isLent ? 'Lent on' : 'Borrowed on', value: shortDate(iou.transactionDate) },
    ...(iou.expectedPaybackDate ? [{ label: 'Payback by', value: shortDate(iou.expectedPaybackDate) }] : []),
    ...(iou.counterpartyPhone ? [{ label: 'Phone', value: <a href={`tel:${iou.counterpartyPhone}`} className="text-primary">{iou.counterpartyPhone}</a> }] : []),
    ...(iou.note ? [{ label: 'For', value: iou.note }] : []),
  ]

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-2">
        <p className="text-sm text-muted-foreground">
          {isOpen ? (isLent ? 'Owes you' : 'You owe') : isLent ? 'You lent' : 'You borrowed'}
        </p>
        <p className={`text-4xl font-extrabold tracking-tight ${!isOpen ? '' : isLent ? 'text-success' : 'text-error'}`}>
          {symbol}{fmtAmount(isOpen ? remaining : iou.amount)}
        </p>
        <p className={`mt-1 text-sm ${isOpen && iou.isOverdue ? 'font-semibold text-warning' : 'text-muted-foreground'}`}>{iouDueLine(iou)}</p>

        {isOpen && iou.amountPaid > 0 && (
          <div className="mt-4">
            <Bar pct={(iou.amountPaid / iou.amount) * 100} color="var(--secondary)" className="h-2.5" />
            <p className="mt-1.5 text-xs text-muted-foreground">{symbol}{fmtAmount(iou.amountPaid)} of {symbol}{fmtAmount(iou.amount)} paid</p>
          </div>
        )}

        <dl className="mt-5 divide-y divide-border rounded-xl border border-border px-4 text-sm">
          {facts.map((fact) => (
            <div key={fact.label} className="flex justify-between gap-4 py-3">
              <dt className="text-muted-foreground">{fact.label}</dt>
              <dd className="text-right font-semibold">{fact.value}</dd>
            </div>
          ))}
        </dl>

        {payments.length > 0 && (
          <>
            <h3 className="mb-2 mt-5 text-sm font-bold">Payments</h3>
            <ul className="divide-y divide-border rounded-xl border border-border px-4 text-sm">
              {payments.map((payment) => (
                <li key={payment._id} className="flex justify-between py-3">
                  <span className="text-muted-foreground">{shortDate(payment.paidOn)}</span>
                  <span className="font-bold">{symbol}{fmtAmount(payment.amount)}</span>
                </li>
              ))}
            </ul>
          </>
        )}

        <div className="mt-5 flex gap-2">
          {isOpen && (
            <button type="button" onClick={onEdit} className={`${quietButton} flex-1 px-2`}>
              <Pencil className="h-4 w-4" />Edit
            </button>
          )}
          {isOpen && (
            <button type="button" onClick={() => setMode('write-off')} className={`${quietButton} flex-1 px-2`}>
              <Ban className="h-4 w-4" />Write off
            </button>
          )}
          <button type="button" onClick={() => setMode('delete')} className={`${quietButton} flex-1 px-2`}>
            <Trash2 className="h-4 w-4" />Delete
          </button>
        </div>
      </div>

      {isOpen && (
        <div className={`grid shrink-0 gap-2 px-5 pt-3 ${isLent ? 'grid-cols-[auto_1fr]' : ''}`}>
          {isLent && (
            <button
              type="button"
              onClick={() => void sendReminder(reminderText(iou.counterpartyName, remaining, symbol, iou), whatsappNumber(iou.counterpartyPhone, currency))}
              className={quietButton}
            >
              <MessageCircle className="h-4 w-4" />Remind
            </button>
          )}
          <button type="button" onClick={() => setMode('pay')} className={primaryButton}>
            {isLent ? 'They paid me' : 'I paid it back'}
          </button>
        </div>
      )}
    </>
  )
}

const IouDetailSheet: React.FC<IouDetailSheetProps> = (props) => (
  <AppSheet open={Boolean(props.iou)} onOpenChange={(open) => !open && props.onClose()} title={props.iou?.counterpartyName ?? ''} bare>
    {props.iou && <DetailBody key={props.iou._id} {...props} iou={props.iou} />}
  </AppSheet>
)

export default IouDetailSheet
