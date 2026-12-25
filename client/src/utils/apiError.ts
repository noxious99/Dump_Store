// One error shape for every failed request, so callers can always show
// `error.message` to the user without knowing how the server phrased it.

export class ApiError extends Error {
  status?: number
  /** Same text as `message`; some handlers on the server call it `msg`. */
  msg: string

  constructor(message: string, status?: number) {
    super(message)
    this.name = 'ApiError'
    this.msg = message
    this.status = status
  }
}

/** The message to show for anything thrown, with a fallback for the unexpected. */
export const errorMessage = (error: unknown, fallback: string): string =>
  error instanceof ApiError ? error.message : fallback
