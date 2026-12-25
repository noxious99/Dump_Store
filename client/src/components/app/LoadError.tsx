import React from 'react'
import { CloudOff } from 'lucide-react'
import { EmptyState } from './bits'
import { quietButton } from './styles'

/** Shown instead of an empty list when the data couldn't be loaded. */
const LoadError: React.FC<{ onRetry: () => void }> = ({ onRetry }) => (
  <EmptyState
    icon={<CloudOff className="h-6 w-6 text-muted-foreground" />}
    title="Couldn't load this"
    body="Check your connection, then try again. Nothing you've saved is lost."
    action={<button type="button" onClick={onRetry} className={quietButton}>Try again</button>}
  />
)

export default LoadError
