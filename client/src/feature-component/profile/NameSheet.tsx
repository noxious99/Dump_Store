import React, { useState } from 'react'
import { Loader2 } from 'lucide-react'
import AppSheet from '@/components/app/AppSheet'
import { Field, FormError } from '@/components/app/bits'
import { fieldClass, primaryButton } from '@/components/app/styles'
import { errorMessage } from '@/utils/apiError'

interface NameSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  name: string
  onSave: (name: string) => Promise<void>
}

const NameForm: React.FC<Omit<NameSheetProps, 'open'>> = ({ name: initial, onSave, onOpenChange }) => {
  const [name, setName] = useState(initial)
  const [error, setError] = useState('')
  const [isBusy, setIsBusy] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return setError('Enter your name')
    setIsBusy(true)
    try {
      await onSave(name.trim())
      onOpenChange(false)
    } catch (err) {
      setError(errorMessage(err, "Couldn't save your name"))
      setIsBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pb-1">
      <Field label="Name">
        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="name" className={fieldClass} />
      </Field>
      <FormError>{error}</FormError>
      <button type="submit" disabled={isBusy} className={`${primaryButton} w-full`}>
        {isBusy && <Loader2 className="h-4 w-4 animate-spin" />}Save name
      </button>
    </form>
  )
}

const NameSheet: React.FC<NameSheetProps> = ({ open, ...props }) => (
  <AppSheet open={open} onOpenChange={props.onOpenChange} title="Your name">
    <NameForm {...props} />
  </AppSheet>
)

export default NameSheet
