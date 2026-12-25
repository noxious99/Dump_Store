import { useEffect, useState } from 'react'

const QUERY = '(pointer: coarse), (max-width: 767px)'

/** True where the on-screen keypad beats a physical keyboard. */
export const useTouchInput = (): boolean => {
  const [isTouch, setIsTouch] = useState(() => window.matchMedia(QUERY).matches)

  useEffect(() => {
    const media = window.matchMedia(QUERY)
    const onChange = () => setIsTouch(media.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  return isTouch
}
