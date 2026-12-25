import React from 'react'

/** Initial on a quiet square. People aren't color coded; amounts are. */
const PersonAvatar: React.FC<{ name: string }> = ({ name }) => (
  <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary/10 text-sm font-bold text-secondary">
    {name.trim().charAt(0).toUpperCase() || '?'}
  </span>
)

export default PersonAvatar
