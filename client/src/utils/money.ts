// Amount formatting shared by every screen. Framework-agnostic.

/** Full amount without a symbol: whole numbers stay whole, cents show as cents. */
export const fmtAmount = (n: number): string => {
  const rounded = Math.round((n + Number.EPSILON) * 100) / 100
  return rounded.toLocaleString('en-US', {
    minimumFractionDigits: Number.isInteger(rounded) ? 0 : 2,
    maximumFractionDigits: 2,
  })
}

/** Rounded, for summaries where cents are noise. */
export const fmtRound = (n: number): string => Math.round(n).toLocaleString('en-US')

/** 1.2k / 34k / 1.5m, for places a full amount can't fit. */
export const fmtShort = (n: number): string => {
  const abs = Math.abs(n)
  const trim = (v: number) => v.toFixed(v >= 100 ? 0 : 1).replace(/\.0$/, '')
  if (abs >= 1_000_000) return `${trim(n / 1_000_000)}m`
  if (abs >= 1_000) return `${trim(n / 1_000)}k`
  return `${Math.round(n)}`
}
