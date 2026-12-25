import React, { useEffect, useRef } from 'react'
import { Delete } from 'lucide-react'
import { useCurrency } from '@/hooks/useCurrency'
import { useTouchInput } from '@/hooks/useTouchInput'
import { evaluateAmount, formatExpression, hasOperator, pressKey } from '@/utils/amount'
import { fmtAmount } from '@/utils/money'

interface AmountDisplayProps {
  value: string
  onChange: (value: string) => void
  onSubmit?: () => void
  /** Accessible name, e.g. "Amount spent". */
  label: string
  autoFocus?: boolean
}

const TYPED: Record<string, string> = { x: '*', X: '*', '×': '*', '÷': '/', ',': '' }

/**
 * The big amount. A real input sits on top, invisible: a keyboard types into
 * it, while inputMode="none" keeps the phone keyboard away since the keypad
 * below is faster.
 */
export const AmountDisplay: React.FC<AmountDisplayProps> = ({ value, onChange, onSubmit, label, autoFocus = true }) => {
  const { symbol } = useCurrency()
  const isTouch = useTouchInput()
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus({ preventScroll: true })
  }, [autoFocus])

  const total = evaluateAmount(value)
  const shown = value ? formatExpression(value) : '0'
  const size = shown.length > 16 ? 'text-2xl' : shown.length > 9 ? 'text-4xl' : 'text-5xl'

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      onSubmit?.()
      return
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (e.key === 'Backspace') {
      e.preventDefault()
      onChange(pressKey(value, 'back'))
      return
    }
    const key = TYPED[e.key] ?? e.key
    if (/^[\d.+\-*/]$/.test(key)) {
      e.preventDefault()
      onChange(pressKey(value, key))
    }
  }

  // Voice typing, screen readers and some phone keyboards set text without key events
  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) =>
    onChange([...e.target.value].map((c) => TYPED[c] ?? c).filter((c) => /^[\d.+\-*/]$/.test(c)).reduce(pressKey, ''))

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault()
    const pasted = evaluateAmount(e.clipboardData.getData('text').replace(/[^\d.+\-*/]/g, ''))
    if (pasted !== null && pasted >= 0) onChange(String(pasted))
  }

  return (
    <div className="group relative flex min-h-[5.5rem] pt-1 flex-col items-center justify-center">
      <div
        aria-hidden
        className={`flex max-w-full items-baseline justify-center gap-1 font-extrabold leading-none tracking-[-0.03em] ${size} ${
          value ? 'text-foreground' : 'text-muted-foreground/50'
        }`}
      >
        <span className="text-[0.6em] font-bold text-muted-foreground">{symbol}</span>
        <span className="whitespace-pre-wrap break-all text-center">{shown}</span>
        <span className="h-[0.8em] w-[2px] translate-y-[0.06em] rounded-full bg-primary opacity-0 group-focus-within:animate-caret group-focus-within:opacity-100" />
      </div>
      <p aria-live="polite" className="mt-1.5 h-5 text-sm font-semibold text-muted-foreground">
        {hasOperator(value) && total !== null ? `= ${symbol}${fmtAmount(total)}` : ''}
      </p>
      <input
        ref={inputRef}
        data-hero
        type="text"
        inputMode={isTouch ? 'none' : 'decimal'}
        autoComplete="off"
        aria-label={label}
        value={value}
        onChange={handleInput}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        className="absolute inset-0 h-full w-full cursor-text opacity-0"
      />
    </div>
  )
}

const KEYS = ['1', '2', '3', 'back', '4', '5', '6', '+', '7', '8', '9', '-', '.', '0', '00', '*']
const KEY_FACE: Record<string, React.ReactNode> = {
  back: <Delete className="h-5 w-5" />,
  '-': '−',
  '*': '×',
}
const KEY_NAME: Record<string, string> = { back: 'Delete', '+': 'Plus', '-': 'Minus', '*': 'Times', '.': 'Decimal point' }

/** Phone keypad with sums built in. Not shown on desktop, where people type. */
export const Keypad: React.FC<{ value: string; onChange: (value: string) => void }> = ({ value, onChange }) => {
  const holdTimer = useRef<number | undefined>(undefined)
  const cleared = useRef(false)

  // Hold delete to clear everything
  const startHold = () => {
    cleared.current = false
    holdTimer.current = window.setTimeout(() => {
      cleared.current = true
      onChange('')
    }, 450)
  }
  const endHold = () => window.clearTimeout(holdTimer.current)
  useEffect(() => endHold, [])

  return (
    <div className="grid grid-cols-4 gap-1.5">
      {KEYS.map((key) => {
        const isDigit = /[\d.]/.test(key)
        return (
          <button
            key={key}
            type="button"
            aria-label={KEY_NAME[key]}
            // Keep focus on the amount so the caret stays where you are typing
            onMouseDown={(e) => e.preventDefault()}
            onPointerDown={key === 'back' ? startHold : undefined}
            onPointerUp={key === 'back' ? endHold : undefined}
            onPointerLeave={key === 'back' ? endHold : undefined}
            onClick={() => {
              if (key === 'back' && cleared.current) return
              onChange(pressKey(value, key))
            }}
            className={`flex h-11.5 touch-manipulation select-none items-center justify-center rounded-xl text-xl font-semibold transition-colors active:bg-grey-x200 ${
              isDigit ? 'bg-grey-x100 text-foreground' : 'text-primary'
            }`}
          >
            {KEY_FACE[key] ?? key}
          </button>
        )
      })}
    </div>
  )
}
