/**
 * An id made on the device before saving. The server keeps one record per id,
 * so a retry after a dropped connection can't log the same thing twice.
 */
export const newClientId = (): string =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 6)}`
