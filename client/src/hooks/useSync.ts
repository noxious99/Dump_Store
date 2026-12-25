import { useCallback, useEffect, useSyncExternalStore } from 'react'
import { useDispatch } from 'react-redux'
import { toast } from 'sonner'
import { dataChanged } from '@/store/uiSlice'
import type { AppDispatch } from '@/store/store'
import { connection } from '@/utils/connection'
import { outbox } from '@/utils/outbox'

const RETRY_MS = 20_000

/** Sends entries made offline as soon as the server answers again. */
export const useSync = (userId: string) => {
  const dispatch = useDispatch<AppDispatch>()
  const items = useSyncExternalStore(outbox.subscribe, outbox.getItems)
  const isReachable = useSyncExternalStore(connection.subscribe, connection.isReachable)
  const waiting = items.filter((item) => !item.problem).length

  const sync = useCallback(async () => {
    const sent = await outbox.send()
    if (sent > 0) toast.success(sent === 1 ? '1 entry synced' : `${sent} entries synced`)
    return sent
  }, [])

  // Also asks again when nothing is waiting, so an old screen gets fresh numbers
  const retry = useCallback(async () => {
    await sync()
    dispatch(dataChanged())
  }, [sync, dispatch])

  useEffect(() => {
    outbox.setUser(userId)
    if (userId) void sync().then((sent) => sent > 0 && dispatch(dataChanged()))
  }, [userId, sync, dispatch])

  const isBehind = waiting > 0 || !isReachable
  useEffect(() => {
    if (!isBehind) return
    const check = () => void retry()
    const onVisible = () => document.visibilityState === 'visible' && check()
    const timer = window.setInterval(onVisible, RETRY_MS)
    window.addEventListener('online', check)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('online', check)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [isBehind, retry])

  return { waiting, rejected: items.filter((item) => item.problem), isReachable, retry, discard: outbox.remove }
}
