const COLORS = ['--primary', '--accent', '--secondary', '--warning']
const PIECES = 42

/** A short burst of confetti for finishing a goal or a debt. Web only. */
export const celebrate = () => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const layer = document.createElement('div')
  layer.setAttribute('aria-hidden', 'true')
  layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:100'
  document.body.appendChild(layer)

  const falls = Array.from({ length: PIECES }, (_, i) => {
    const piece = document.createElement('i')
    const size = 6 + Math.random() * 6
    piece.style.cssText = `position:absolute;left:50%;top:45%;width:${size}px;height:${size * 0.5}px;border-radius:2px;background:var(${COLORS[i % COLORS.length]})`
    layer.appendChild(piece)
    const angle = Math.random() * Math.PI * 2
    const x = Math.cos(angle) * (60 + Math.random() * 160)
    const y = Math.sin(angle) * 120 - 160
    const turn = Math.random() * 720
    return piece.animate(
      [
        { transform: 'translate(0,0) rotate(0)', opacity: 1 },
        { transform: `translate(${x}px,${y}px) rotate(${turn}deg)`, opacity: 1, offset: 0.35, easing: 'ease-in' },
        { transform: `translate(${x * 1.3}px,${y + 520}px) rotate(${turn * 2}deg)`, opacity: 0 },
      ],
      { duration: 1300 + Math.random() * 500, easing: 'ease-out', fill: 'forwards' }
    ).finished
  })
  void Promise.allSettled(falls).then(() => layer.remove())
}
