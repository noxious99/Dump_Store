import { useCallback, useEffect, useState } from 'react'
import moment from 'moment'
import axiosInstance from '@/utils/axiosInstance'
import { DAY_FORMAT } from '@/utils/dates'
import type { CategoryOption, ExpenseRecord } from '@/types/expenseTracker'
import type { Iou } from '@/types/iou'

export interface AddData {
  categories: CategoryOption[]
  /** This month and last, so repeats show up from day one of a new month. */
  recentExpenses: ExpenseRecord[]
  /** Names used before, most recent first, for one-tap picking. */
  people: string[]
  addCategory: (category: CategoryOption) => void
}

const monthRecords = (date: moment.Moment) =>
  axiosInstance
    .get('/v1/expenses/details', { params: { date: date.format(DAY_FORMAT) } })
    .then((res) => (res.data?.expenseRecords ?? []) as ExpenseRecord[])

/** What the Add sheet suggests from. Loaded each time it opens. */
export const useAddData = (open: boolean): AddData => {
  const [categories, setCategories] = useState<CategoryOption[]>([])
  const [recentExpenses, setRecentExpenses] = useState<ExpenseRecord[]>([])
  const [people, setPeople] = useState<string[]>([])

  useEffect(() => {
    if (!open) return
    // Suggestions are a bonus: if one fails to load, the form still works
    axiosInstance.get('/v1/expenses/category').then((res) => setCategories(res.data ?? [])).catch(() => {})
    Promise.all([monthRecords(moment()), monthRecords(moment().subtract(1, 'month'))])
      .then((months) => setRecentExpenses(months.flat()))
      .catch(() => {})
    axiosInstance
      .get('/v1/iou')
      .then((res) => {
        const names = ((res.data?.ious ?? []) as Iou[]).map((iou) => iou.counterpartyName)
        setPeople([...new Set(names)])
      })
      .catch(() => {})
  }, [open])

  const addCategory = useCallback((category: CategoryOption) => {
    setCategories((list) => [...list, category])
  }, [])

  return { categories, recentExpenses, people, addCategory }
}
