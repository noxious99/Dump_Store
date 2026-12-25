import React from 'react'
import logo from '../assets/tracero_logo.png'

// The white logo PNG recolored with the brand gradient through a CSS mask
const logoMask: React.CSSProperties = {
  aspectRatio: '558 / 502',
  WebkitMask: `url(${logo}) center / contain no-repeat`,
  mask: `url(${logo}) center / contain no-repeat`,
}

const Logo: React.FC = () => (
  <span className="flex items-center gap-2.5">
    <span role="img" aria-label="Tracero" className="block h-6 bg-gradient-to-r from-primary to-accent sm:h-7" style={logoMask} />
    <span aria-hidden className="text-base font-extrabold tracking-tight text-foreground sm:text-lg">Tracero</span>
  </span>
)

export default Logo
