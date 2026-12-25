import type { ExpensePayload, IncomePayload } from '@/types/expenseTracker'
import axiosInstance from './axiosInstance'
import { ApiError } from './apiError'

// Entries made without a connection, kept on the device until they reach the
// server. Each user has their own list, so nothing syncs into another account.
// No DOM besides localStorage; swap the two storage calls for the RN app.

export type OutboxItem = {
  /** Also sent as `clientId`, so syncing twice saves once. */
  id: string
  label: string
  /** Why the server turned it down. Needs the user; it won't be retried. */
  problem?: string
} & ({ kind: 'expense'; payload: ExpensePayload } | { kind: 'income'; payload: IncomePayload })

const EMPTY: OutboxItem[] = []
const storageKey = (user: string) => `TRACERO_OUTBOX_${user}`

let userId = ''
let items: OutboxItem[] = EMPTY
let isSending = false
const listeners = new Set<() => void>()

const read = (user: string): OutboxItem[] => {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey(user)) ?? '[]')
    return Array.isArray(saved) ? saved : EMPTY
  } catch {
    return EMPTY
  }
}

const change = (update: (current: OutboxItem[]) => OutboxItem[]) => {
  // Read first: another tab may have added to the list
  const next = update(read(userId))
  localStorage.setItem(storageKey(userId), JSON.stringify(next))
  items = next
  listeners.forEach((listener) => listener())
}

export const outbox = {
  subscribe: (listener: () => void) => {
    listeners.add(listener)
    return () => void listeners.delete(listener)
  },
  getItems: () => items,

  setUser: (id: string) => {
    userId = id
    items = id ? read(id) : EMPTY
    listeners.forEach((listener) => listener())
  },

  /** False when the device can't store it, so the caller can say it wasn't saved. */
  add: (item: OutboxItem): boolean => {
    if (!userId) return false
    try {
      change((list) => [...list, item])
      return true
    } catch {
      return false
    }
  },

  remove: (id: string) => change((list) => list.filter((item) => item.id !== id)),

  /** Sends what's waiting, oldest first. Resolves to how many were saved. */
  send: async (): Promise<number> => {
    if (isSending || !userId) return 0
    isSending = true
    const sender = userId
    let sent = 0
    try {
      for (const item of read(sender).filter((i) => !i.problem)) {
        try {
          await axiosInstance.post(item.kind === 'expense' ? '/v1/expenses' : '/v1/expenses/add-income', {
            ...item.payload,
            clientId: item.id,
          })
        } catch (error) {
          const status = error instanceof ApiError ? error.status : undefined
          // Still offline, signed out, or the server is having trouble: try later
          if (!status || status === 401 || status === 429 || status >= 500 || userId !== sender) break
          const problem = (error as ApiError).message
          change((list) => list.map((i) => (i.id === item.id ? { ...i, problem } : i)))
          continue
        }
        if (userId !== sender) break
        outbox.remove(item.id)
        sent += 1
      }
    } finally {
      isSending = false
    }
    return sent
  },
}

/** Whether a failed save never got an answer, so it's worth keeping for later. */
export const isOffline = (error: unknown): boolean => error instanceof ApiError && error.status === undefined
