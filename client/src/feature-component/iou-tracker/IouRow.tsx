import React from 'react'
import { ChevronRight } from 'lucide-react'
import PersonAvatar from '@/components/app/PersonAvatar'
import { useCurrency } from '@/hooks/useCurrency'
import { iouDueLine, isOpenIou, remainingOf } from '@/utils/ious'
import { fmtAmount } from '@/utils/money'
import type { Iou } from '@/types/iou'

interface IouRowProps {
  iou: Iou
  onOpen: () => void
  /** Inside one person's sheet the note says more than their name. */
  hidePerson?: boolean
}

const IouRow: React.FC<IouRowProps> = ({ iou, onOpen, hidePerson }) => {
  const { symbol } = useCurrency()
  const isLent = iou.type === 'lent'
  const isOpen = isOpenIou(iou)
  const title = hidePerson ? iou.note || (isLent ? 'You lent' : 'You borrowed') : iou.counterpartyName
  const status = iouDueLine(iou)

  return (
    <button type="button" onClick={onOpen} className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-grey-x100">
      {!hidePerson && <PersonAvatar name={iou.counterpartyName} />}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">{title}</span>
        <span className="block truncate text-xs text-muted-foreground">
          <span className={isOpen && iou.isOverdue ? 'font-semibold text-warning' : ''}>{status}</span>
          {!hidePerson && iou.note && `, ${iou.note}`}
        </span>
      </span>
      <span className="shrink-0 text-right">
        <span className={`block text-sm font-bold ${!isOpen ? 'text-muted-foreground' : isLent ? 'text-success' : 'text-error'}`}>
          {symbol}{fmtAmount(isOpen ? remainingOf(iou) : iou.amount)}
        </span>
        {isOpen && <span className="block text-xs text-muted-foreground">{isLent ? 'owes you' : 'you owe'}</span>}
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
    </button>
  )
}

export default IouRow
