/** Web only: makes the app open without a connection. */
export const registerServiceWorker = () => {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then(() => navigator.serviceWorker.ready)
      .then((registration) => {
        // Give the other sections time to load, then keep everything seen so far
        window.setTimeout(() => {
          const urls = performance.getEntriesByType('resource').map((entry) => entry.name)
          registration.active?.postMessage({ type: 'keep-files', urls })
        }, 5000)
      })
      .catch(() => {}) // the app works the same, only not offline
  })
}
