import React, { useState } from 'react'
import { Check, ChevronRight, X } from 'lucide-react'
import { Panel } from '@/components/app/bits'

export interface StartStep {
  title: string
  why: string
  isDone: boolean
  onStart: () => void
}

const hiddenKey = (userId: string) => `TRACERO_START_HIDDEN_${userId}`

const isHidden = (userId: string): boolean => {
  try {
    return localStorage.getItem(hiddenKey(userId)) === '1'
  } catch {
    return false
  }
}

/** The first few things that make the app useful. Goes away once they're done. */
const GettingStarted: React.FC<{ userId: string; steps: StartStep[] }> = ({ userId, steps }) => {
  const [hidden, setHidden] = useState(() => isHidden(userId))
  const done = steps.filter((s) => s.isDone).length
  if (hidden || done === steps.length) return null

  return (
    <Panel className="overflow-hidden">
      <div className="flex items-start gap-3 py-2 pl-4 pr-2">
        <div className="min-w-0 flex-1 pt-2">
          <h2 className="text-base font-bold">Get set up</h2>
          <p className="text-sm text-muted-foreground">{done} of {steps.length} done</p>
        </div>
        <button
          type="button"
          aria-label="Hide setup list"
          onClick={() => {
            setHidden(true)
            try {
              localStorage.setItem(hiddenKey(userId), '1')
            } catch {
              // Comes back next time, which is fine
            }
          }}
          className="flex h-11 w-11 items-center justify-center rounded-xl text-muted-foreground hover:bg-grey-x100"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <ul className="divide-y divide-border border-t border-border">
        {steps.map((step) => (
          <li key={step.title}>
            {step.isDone ? (
              <p className="flex items-center gap-3 px-4 py-3 text-sm text-muted-foreground">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-success text-white"><Check className="h-3.5 w-3.5" strokeWidth={3} /></span>
                <span className="line-through"><span className="sr-only">Done: </span>{step.title}</span>
              </p>
            ) : (
              <button type="button" onClick={step.onStart} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-grey-x100">
                <span className="h-6 w-6 shrink-0 rounded-full border-2 border-grey-x300" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{step.title}</span>
                  <span className="block text-xs text-muted-foreground">{step.why}</span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </button>
            )}
          </li>
        ))}
      </ul>
    </Panel>
  )
}

export default GettingStarted
