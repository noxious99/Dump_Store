import React, { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { Field, FormError } from '@/components/app/bits'
import { fieldClass, primaryButton } from '@/components/app/styles'
import AuthShell from '@/feature-component/auth/AuthShell'
import { errorMessage } from '@/utils/apiError'
import axiosInstance from '@/utils/axiosInstance'

/** Without a token it asks for an email; the emailed link brings the token back. */
const ResetPassword: React.FC = () => {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isVisible, setIsVisible] = useState(false)
  const [error, setError] = useState('')
  const [isBusy, setIsBusy] = useState(false)
  const [isDone, setIsDone] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (token && password.length < 8) return setError('Use at least 8 characters')
    if (!token && !email.includes('@')) return setError('Enter the email you signed up with')
    setIsBusy(true)
    try {
      if (token) await axiosInstance.post('/v1/user/password/reset', { token, newPassword: password })
      else await axiosInstance.post('/v1/user/password/forgot', { email: email.trim() })
      setIsDone(true)
    } catch (err) {
      setError(errorMessage(err, token ? "Couldn't change the password. Ask for a new link and try again" : "Couldn't send the link. Try again in a moment"))
    } finally {
      setIsBusy(false)
    }
  }

  const title = isDone ? (token ? 'Password changed' : 'Check your email') : token ? 'Choose a new password' : 'Forgot your password?'
  const body = isDone
    ? token
      ? 'Sign in with your new password.'
      : `We sent a link to ${email.trim()}. Open it to choose a new password.`
    : token
      ? 'At least 8 characters.'
      : "Enter your email and we'll send you a link to choose a new one."

  return (
    <AuthShell headline="Reset your password." sub="A new password takes a minute. Your records stay as they are.">
      <div className="w-full max-w-[440px] rounded-2xl bg-card p-6 xl:border xl:border-border">
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">{body}</p>

        {isDone ? (
          <Link to="/auth?mode=signin" className={`${primaryButton} mt-6 w-full`}>Sign in</Link>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            {token ? (
              <Field label="New password">
                <span className="relative block">
                  <input type={isVisible ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" className={`${fieldClass} pr-12`} />
                  <button
                    type="button"
                    aria-label={isVisible ? 'Hide password' : 'Show password'}
                    onClick={() => setIsVisible((v) => !v)}
                    className="absolute right-1 top-1 flex h-10 w-10 items-center justify-center text-muted-foreground hover:text-foreground"
                  >
                    {isVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </span>
              </Field>
            ) : (
              <Field label="Email">
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="your@email.com" className={fieldClass} />
              </Field>
            )}
            <FormError>{error}</FormError>
            <button type="submit" disabled={isBusy} className={`${primaryButton} w-full`}>
              {isBusy && <Loader2 className="h-4 w-4 animate-spin" />}
              {token ? 'Change password' : 'Send link'}
            </button>
            <Link to="/auth?mode=signin" className="block py-2 text-center text-sm font-semibold text-primary hover:underline">Back to sign in</Link>
          </form>
        )}
      </div>
    </AuthShell>
  )
}

export default ResetPassword
