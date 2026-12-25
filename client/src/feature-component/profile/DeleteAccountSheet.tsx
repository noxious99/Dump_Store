import React, { useState } from 'react'
import { Loader2 } from 'lucide-react'
import AppSheet from '@/components/app/AppSheet'
import { Field, FormError } from '@/components/app/bits'
import { dangerButton, fieldClass } from '@/components/app/styles'
import { errorMessage } from '@/utils/apiError'
import axiosInstance from '@/utils/axiosInstance'

const DeleteForm: React.FC<{ onDeleted: () => void }> = ({ onDeleted }) => {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isBusy, setIsBusy] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!password) return setError('Enter your password to confirm')
    setIsBusy(true)
    try {
      await axiosInstance.delete('/v1/user/account', { data: { password } })
      onDeleted()
    } catch (err) {
      setError(errorMessage(err, "Couldn't delete the account"))
      setIsBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pb-1">
      <p className="text-sm text-muted-foreground">
        This removes your records, goals, IOUs and budgets for good. Export your data first if you may want it later.
      </p>
      <Field label="Your password">
        <input type="password" autoFocus value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" className={fieldClass} />
      </Field>
      <FormError>{error}</FormError>
      <button type="submit" disabled={isBusy} className={`${dangerButton} w-full`}>
        {isBusy && <Loader2 className="h-4 w-4 animate-spin" />}Delete my account
      </button>
    </form>
  )
}

const DeleteAccountSheet: React.FC<{ open: boolean; onOpenChange: (open: boolean) => void; onDeleted: () => void }> = ({ open, onOpenChange, onDeleted }) => (
  <AppSheet open={open} onOpenChange={onOpenChange} title="Delete your account">
    <DeleteForm onDeleted={onDeleted} />
  </AppSheet>
)

export default DeleteAccountSheet
