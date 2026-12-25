import type { AxiosRequestConfig } from 'axios'

// The last answer for each screen, so the app still opens without a connection.
// Kept on the device next to the session and cleared with it on sign out.

const PREFIX = 'TRACERO_READ_'
const MAX_ENTRIES = 24
/** Lists the screens are built from. Search, exports and AI text aren't kept. */
const CACHED = [
  '/v1/expenses/details', '/v1/expenses/category', '/v1/expenses/budget-allocate', '/v1/expenses/recurring',
  '/v1/goals', '/v1/iou',
]

const keyFor = ({ url = '', params, method }: AxiosRequestConfig): string | null => {
  if ((method ?? 'get').toLowerCase() !== 'get' || !CACHED.includes(url)) return null
  // One copy per month is enough; the screens ask by day
  const { date, ...rest } = (params ?? {}) as Record<string, string>
  return `${PREFIX}${url}?${date?.slice(0, 7) ?? ''}${JSON.stringify(rest)}`
}

const keys = () => Object.keys(localStorage).filter((key) => key.startsWith(PREFIX))

export const readCache = {
  save: (config: AxiosRequestConfig, data: unknown) => {
    const key = keyFor(config)
    if (!key) return
    try {
      const existing = keys()
      if (!existing.includes(key) && existing.length >= MAX_ENTRIES) {
        const age = (k: string) => Number(JSON.parse(localStorage.getItem(k) ?? '{}').at ?? 0)
        localStorage.removeItem(existing.reduce((oldest, k) => (age(k) < age(oldest) ? k : oldest)))
      }
      localStorage.setItem(key, JSON.stringify({ at: Date.now(), data }))
    } catch {
      // Storage full or blocked: the app only loses the offline copy
    }
  },
  load: (config: AxiosRequestConfig): unknown => {
    const key = keyFor(config)
    try {
      return key ? JSON.parse(localStorage.getItem(key) ?? 'null')?.data : undefined
    } catch {
      return undefined
    }
  },
  clear: () => keys().forEach((key) => localStorage.removeItem(key)),
}
