import React, { useState } from 'react'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import AppSheet from '@/components/app/AppSheet'
import { Field, FormError } from '@/components/app/bits'
import { fieldClass, primaryButton } from '@/components/app/styles'
import { errorMessage } from '@/utils/apiError'
import axiosInstance from '@/utils/axiosInstance'

const PasswordForm: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [isVisible, setIsVisible] = useState(false)
  const [error, setError] = useState('')
  const [isBusy, setIsBusy] = useState(false)
  const type = isVisible ? 'text' : 'password'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!current) return setError('Enter your current password')
    if (next.length < 8) return setError('The new password needs at least 8 characters')
    if (next === current) return setError('Pick a password different from the current one')
    setIsBusy(true)
    try {
      await axiosInstance.put('/v1/user/password', { currentPassword: current, newPassword: next })
      toast.success('Password changed')
      onDone()
    } catch (err) {
      setError(errorMessage(err, "Couldn't change the password"))
      setIsBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pb-1">
      <Field label="Current password">
        <input type={type} autoFocus value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" className={fieldClass} />
      </Field>
      {/* Seeing what you type replaces typing it twice */}
      <Field label="New password, at least 8 characters">
        <input type={type} value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" className={fieldClass} />
      </Field>
      <button type="button" onClick={() => setIsVisible((v) => !v)} className="flex h-9 items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground">
        {isVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        {isVisible ? 'Hide passwords' : 'Show passwords'}
      </button>
      <FormError>{error}</FormError>
      <button type="submit" disabled={isBusy} className={`${primaryButton} w-full`}>
        {isBusy && <Loader2 className="h-4 w-4 animate-spin" />}Change password
      </button>
    </form>
  )
}

const PasswordSheet: React.FC<{ open: boolean; onOpenChange: (open: boolean) => void }> = ({ open, onOpenChange }) => (
  <AppSheet open={open} onOpenChange={onOpenChange} title="Change password">
    <PasswordForm onDone={() => onOpenChange(false)} />
  </AppSheet>
)

export default PasswordSheet
