import { useCallback, useEffect, useState } from 'react'
import moment from 'moment'
import axiosInstance from '@/utils/axiosInstance'
import type { ExpenseDetails } from '@/types/expenseTracker'

/** A finished month and the one before it, for comparing. */
export const useRecap = (month: moment.Moment) => {
  const key = month.format('YYYY-MM')
  const [data, setData] = useState<{ key: string; details: ExpenseDetails; before: ExpenseDetails } | null>(null)
  const [hasFailed, setHasFailed] = useState(false)

  const load = useCallback(async () => {
    const get = (date: string) => axiosInstance.get<ExpenseDetails>('/v1/expenses/details', { params: { date } }).then((r) => r.data)
    setHasFailed(false)
    try {
      const [details, before] = await Promise.all([
        get(`${key}-01`),
        get(`${moment(`${key}-01`).subtract(1, 'month').format('YYYY-MM')}-01`),
      ])
      setData({ key, details, before })
    } catch {
      setHasFailed(true)
    }
  }, [key])

  useEffect(() => {
    void load()
  }, [load])

  return { data: data?.key === key ? data : null, hasFailed, retry: load }
}
