import React, { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { FormError } from '@/components/app/bits'
import { primaryButton } from '@/components/app/styles'
import { useTouchInput } from '@/hooks/useTouchInput'
import { AmountDisplay, Keypad } from './AmountEntry'

interface AmountLayoutProps {
  value: string
  onChange: (value: string) => void
  amountLabel: string
  submitLabel: string
  onSubmit: () => void
  isBusy?: boolean
  error?: string
  /** Shown above the amount. */
  top?: React.ReactNode
  autoFocus?: boolean
  children?: React.ReactNode
}

/**
 * The layout every amount form shares: the number on top, its details in the
 * middle, keypad and button pinned at the bottom in thumb reach. The keypad
 * steps aside while a text field has the phone keyboard open.
 */
const AmountLayout: React.FC<AmountLayoutProps> = ({
  value, onChange, amountLabel, submitLabel, onSubmit, isBusy = false, error, top, autoFocus, children,
}) => {
  const isTouch = useTouchInput()
  const [isTyping, setIsTyping] = useState(false)

  const submit = () => {
    if (!isBusy) onSubmit()
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Outside the scroll area, so the number never leaves the screen */}
      <div className="shrink-0 px-5" onFocusCapture={() => setIsTyping(false)}>
        {top}
        <AmountDisplay value={value} onChange={onChange} onSubmit={submit} label={amountLabel} autoFocus={autoFocus} />
      </div>
      <div
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-1"
        onFocusCapture={(e) => {
          const field = e.target as HTMLElement
          setIsTyping(field.matches('input:not([type=date]):not([type=checkbox]), textarea'))
        }}
        onBlurCapture={(e) => {
          if (!e.relatedTarget) setIsTyping(false)
        }}
      >
        {children}
      </div>
      <div className="shrink-0 space-y-2.5 px-5 pt-3">
        <FormError>{error}</FormError>
        {isTouch && !isTyping && <Keypad value={value} onChange={onChange} />}
        <button type="button" onClick={submit} disabled={isBusy} className={`${primaryButton} w-full`}>
          {isBusy && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitLabel}
        </button>
      </div>
    </div>
  )
}

export default AmountLayout
