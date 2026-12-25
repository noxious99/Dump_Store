import React, { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { dangerButton, primaryButton, quietButton } from './styles'

interface ConfirmBoxProps {
  title: string
  body: string
  confirmLabel: string
  onConfirm: () => Promise<unknown> | void
  onCancel: () => void
  cancelLabel?: string
  /** Red button for things that can't be undone. */
  isDanger?: boolean
}

/** Asks in place, inside the sheet, instead of stacking a second dialog. */
const ConfirmBox: React.FC<ConfirmBoxProps> = ({ title, body, confirmLabel, onConfirm, onCancel, cancelLabel, isDanger = true }) => {
  const [isBusy, setIsBusy] = useState(false)
  return (
    <div role="alertdialog" aria-label={title}>
      <p className="text-base font-bold">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{body}</p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button type="button" onClick={onCancel} disabled={isBusy} className={quietButton}>
          {cancelLabel ?? (isDanger ? 'Keep it' : 'Cancel')}
        </button>
        <button
          type="button"
          disabled={isBusy}
          onClick={async () => {
            setIsBusy(true)
            try {
              await onConfirm()
            } finally {
              setIsBusy(false)
            }
          }}
          className={isDanger ? dangerButton : primaryButton}
        >
          {isBusy && <Loader2 className="h-4 w-4 animate-spin" />}
          {confirmLabel}
        </button>
      </div>
    </div>
  )
}

export default ConfirmBox
