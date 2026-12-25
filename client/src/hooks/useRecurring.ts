import { useCallback, useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { toast } from 'sonner'
import axiosInstance from '@/utils/axiosInstance'
import { errorMessage } from '@/utils/apiError'
import { selectDataVersion } from '@/store/uiSlice'
import type { RecurringRule } from '@/types/expenseTracker'

export interface RuleEdit {
  amount: number
  note: string
  anchorDay?: number
}

/** Repeating bills and income, shared by Home and Expenses. */
export const useRecurring = () => {
  const dataVersion = useSelector(selectDataVersion)
  const [rules, setRules] = useState<RecurringRule[]>([])
  const [monthlyTotal, setMonthlyTotal] = useState(0)

  const refetch = useCallback(async () => {
    const { data } = await axiosInstance.get('/v1/expenses/recurring')
    setRules(data?.rules ?? [])
    setMonthlyTotal(data?.monthlyExpenseTotal ?? 0)
  }, [])

  useEffect(() => {
    refetch().catch(() => {}) // the pages using this show their own load errors
  }, [refetch, dataVersion])

  const run = async (work: () => Promise<unknown>, done: string, fallback: string) => {
    try {
      await work()
      await refetch()
      toast.success(done)
      return true
    } catch (error) {
      toast.error(errorMessage(error, fallback))
      return false
    }
  }

  return {
    rules,
    monthlyTotal,
    toggleRule: (rule: RecurringRule) =>
      run(
        () => axiosInstance.patch(`/v1/expenses/recurring/${rule._id}`, { isActive: !rule.isActive }),
        rule.isActive ? 'Paused' : 'Back on from the next due date',
        "Couldn't change that"
      ),
    editRule: (rule: RecurringRule, edit: RuleEdit) =>
      run(() => axiosInstance.patch(`/v1/expenses/recurring/${rule._id}`, edit), 'Changes saved', "Couldn't save the changes"),
    deleteRule: (rule: RecurringRule) =>
      run(
        () => axiosInstance.delete(`/v1/expenses/recurring/${rule._id}`),
        'Stopped repeating. Past entries are kept',
        "Couldn't delete that"
      ),
  }
}

export type RecurringActions = ReturnType<typeof useRecurring>
