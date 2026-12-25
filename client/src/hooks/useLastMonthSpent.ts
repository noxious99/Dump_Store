import { useEffect, useState } from 'react'
import type moment from 'moment'
import axiosInstance from '@/utils/axiosInstance'
import type { ExpenseDetails } from '@/types/expenseTracker'

/**
 * What was spent the month before; null until known. Waits for `isReady`: any
 * month's request logs due repeats, and this month's should be the one that does.
 */
export const useLastMonthSpent = (month: moment.Moment, isReady: boolean): number | null => {
  const [spent, setSpent] = useState<number | null>(null)
  const date = `${month.clone().subtract(1, 'month').format('YYYY-MM')}-01`

  useEffect(() => {
    if (!isReady) return
    let isStale = false
    axiosInstance
      .get<ExpenseDetails>('/v1/expenses/details', { params: { date } })
      .then(({ data }) => !isStale && setSpent(data.totalSpend?.amount ?? 0))
      .catch(() => {}) // only decides whether two extras show up
    return () => {
      isStale = true
    }
  }, [date, isReady])

  return spent
}
