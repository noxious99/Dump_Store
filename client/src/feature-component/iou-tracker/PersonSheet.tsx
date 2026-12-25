import React, { useState } from 'react'
import { MessageCircle } from 'lucide-react'
import AppSheet from '@/components/app/AppSheet'
import ConfirmBox from '@/components/app/ConfirmBox'
import { primaryButton, quietButton } from '@/components/app/styles'
import { useCurrency } from '@/hooks/useCurrency'
import type { IouActions } from '@/hooks/useIous'
import { todayKey } from '@/utils/dates'
import { byUrgency, isOpenIou, reminderText, whatsappNumber, type PersonBalance } from '@/utils/ious'
import { fmtAmount } from '@/utils/money'
import { sendReminder } from '@/utils/sendReminder'
import type { Iou } from '@/types/iou'
import CashFlowToggle from './CashFlowToggle'
import IouRow from './IouRow'

interface PersonSheetProps {
  person: PersonBalance | null
  onClose: () => void
  onOpenIou: (iou: Iou) => void
  actions: IouActions
}

/** The sheet's content; wide screens show it beside the list instead. */
export const PersonBody: React.FC<PersonSheetProps & { person: PersonBalance }> = ({ person, onClose, onOpenIou, actions }) => {
  const { symbol, currency } = useCurrency()
  const [isSettling, setIsSettling] = useState(false)
  const [recordCashFlow, setRecordCashFlow] = useState(true)
  const { net, open } = person
  const closed = person.all.filter((i) => !isOpenIou(i))

  if (isSettling) {
    return (
      <div className="space-y-4 px-5 pt-1">
        <CashFlowToggle checked={recordCashFlow} onChange={setRecordCashFlow} label="Also log the payments in my records" />
        <ConfirmBox
          title={`Settle everything with ${person.name}?`}
          body={`${open.length} open ${open.length === 1 ? 'IOU is' : 'IOUs are'} marked as paid today.${
            net !== 0 ? ` ${net > 0 ? `${person.name} pays you` : `You pay ${person.name}`} ${symbol}${fmtAmount(Math.abs(net))}.` : ''
          }`}
          confirmLabel="Settle all"
          isDanger={false}
          onCancel={() => setIsSettling(false)}
          onConfirm={async () => {
            if (await actions.settleAll(person.name, open, { paidOn: todayKey(), recordCashFlow })) {
              setIsSettling(false)
              onClose()
            }
          }}
        />
      </div>
    )
  }

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-2">
        <div className="px-5">
          <p className="text-sm text-muted-foreground">
            {open.length === 0 ? 'All settled' : net === 0 ? 'You two are even' : net > 0 ? 'Owes you overall' : 'You owe overall'}
          </p>
          {net !== 0 && (
            <p className={`text-4xl font-extrabold tracking-tight ${net > 0 ? 'text-success' : 'text-error'}`}>
              {symbol}{fmtAmount(Math.abs(net))}
            </p>
          )}
        </div>
        {open.length > 0 && (
          <div className="mt-4 divide-y divide-border border-y border-border px-1">
            {[...open].sort(byUrgency).map((iou) => <IouRow key={iou._id} iou={iou} hidePerson onOpen={() => onOpenIou(iou)} />)}
          </div>
        )}
        {closed.length > 0 && (
          <>
            <h3 className="mb-1 mt-5 px-5 text-sm font-bold">Past</h3>
            <div className="divide-y divide-border px-1">
              {closed.map((iou) => <IouRow key={iou._id} iou={iou} hidePerson onOpen={() => onOpenIou(iou)} />)}
            </div>
          </>
        )}
      </div>
      {open.length > 0 && (
        <div className={`grid shrink-0 gap-2 px-5 pt-3 ${net > 0 ? 'grid-cols-[auto_1fr]' : ''}`}>
          {net > 0 && (
            <button
              type="button"
              onClick={() => void sendReminder(reminderText(person.name, net, symbol, open.length === 1 ? open[0] : undefined), whatsappNumber(person.phone, currency))}
              className={quietButton}
            >
              <MessageCircle className="h-4 w-4" />Remind
            </button>
          )}
          <button type="button" onClick={() => setIsSettling(true)} className={primaryButton}>Settle up</button>
        </div>
      )}
    </>
  )
}

/** Everything between you and one person, with one button to clear it. */
const PersonSheet: React.FC<PersonSheetProps> = (props) => (
  <AppSheet open={Boolean(props.person)} onOpenChange={(open) => !open && props.onClose()} title={props.person?.name ?? ''} bare>
    {props.person && <PersonBody key={props.person.key} {...props} person={props.person} />}
  </AppSheet>
)

export default PersonSheet
