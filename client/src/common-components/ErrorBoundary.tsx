import React from 'react'
import { primaryButton } from '@/components/app/styles'

/** Keeps one broken view from blanking the whole app. */
class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean }> {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error: Error) {
    console.error('View crashed:', error)
  }

  render() {
    if (!this.state.hasError) return this.props.children
    return (
      <div role="alert" className="mx-auto flex max-w-sm flex-col items-center px-6 py-24 text-center">
        <h1 className="text-xl font-extrabold tracking-tight">This page stopped working</h1>
        <p className="mb-6 mt-2 text-sm text-muted-foreground">Your data is safe. Reload to carry on.</p>
        <button type="button" onClick={() => window.location.reload()} className={primaryButton}>Reload</button>
      </div>
    )
  }
}

export default ErrorBoundary
