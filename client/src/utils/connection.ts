// Whether the server can be reached, judged by the last request instead of the
// phone's signal, which can be full while nothing gets through.

let isReachable = true
const listeners = new Set<() => void>()

export const connection = {
  subscribe: (listener: () => void) => {
    listeners.add(listener)
    return () => void listeners.delete(listener)
  },
  isReachable: () => isReachable,
  report: (reachable: boolean) => {
    if (reachable === isReachable) return
    isReachable = reachable
    listeners.forEach((listener) => listener())
  },
}
