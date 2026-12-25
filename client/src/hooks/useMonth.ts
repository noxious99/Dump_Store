import { useCallback, useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { toast } from 'sonner'
import moment from 'moment'
import axiosInstance from '@/utils/axiosInstance'
import { errorMessage } from '@/utils/apiError'
import { DAY_FORMAT } from '@/utils/dates'
import { dataChanged, selectDataVersion } from '@/store/uiSlice'
import type { AppDispatch } from '@/store/store'
import type { BudgetAllocation, ExpenseDetails } from '@/types/expenseTracker'

interface MonthData {
  key: string
  details: ExpenseDetails
  allocations: BudgetAllocation[]
}

/** Everything about one month of money: records, totals, budget, category budgets. */
export const useMonth = (month: moment.Moment) => {
  const dispatch = useDispatch<AppDispatch>()
  const dataVersion = useSelector(selectDataVersion)
  const key = month.format('YYYY-MM')
  const [data, setData] = useState<MonthData | null>(null)
  const [hasFailed, setHasFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let isStale = false
    const load = async () => {
      // Any day in the month will do; today keeps "this month" on the user's clock
      const now = moment()
      const date = now.format('YYYY-MM') === key ? now.format(DAY_FORMAT) : `${key}-01`
      const { data: details, statusText } = await axiosInstance.get<ExpenseDetails>('/v1/expenses/details', { params: { date } })
      const budgetId = details.monthlyBudget?._id
      const allocations = budgetId
        ? await axiosInstance
            .get('/v1/expenses/budget-allocate', { params: { budgetId } })
            .then((res) => (res.data?.categories ?? []) as BudgetAllocation[])
            .catch(() => [])
        : []
      if (isStale) return
      setData({ key, details, allocations })
      setHasFailed(false)
      // An offline copy would announce the same entries again
      const added = statusText === 'cached' ? 0 : details.recurring?.materialized ?? 0
      if (added > 0) toast.info(added === 1 ? '1 repeating entry logged for you' : `${added} repeating entries logged for you`)
    }
    load().catch(() => !isStale && setHasFailed(true))
    return () => {
      isStale = true
    }
  }, [key, dataVersion, attempt])

  const run = useCallback(async (work: () => Promise<unknown>, done: string, fallback: string) => {
    try {
      await work()
      dispatch(dataChanged())
      toast.success(done)
      return true
    } catch (error) {
      toast.error(errorMessage(error, fallback))
      return false
    }
  }, [dispatch])

  const budgetId = data?.details.monthlyBudget?._id ?? ''

  const saveBudget = (amount: number) =>
    run(
      () =>
        budgetId
          ? axiosInstance.patch('/v1/expenses/monthly-budget', { budgetId, amount })
          : axiosInstance.post('/v1/expenses/monthly-budget', { amount }),
      'Budget saved',
      "Couldn't save the budget"
    )

  const copyLastBudget = () =>
    run(() => axiosInstance.post('/v1/expenses/monthly-budget/copy-last'), 'Budget set from last month', "Couldn't copy the budget")

  const saveAllocation = (categoryId: string, amount: number) => {
    const exists = data?.allocations.some((a) => a.categoryId === categoryId && !a.isVirtual)
    return run(
      () =>
        exists
          ? axiosInstance.patch('/v1/expenses/budget-allocate', { budgetId, categoryId, amount })
          : axiosInstance.post('/v1/expenses/budget-allocate', { budgetId, categoryId, allocatedAmount: amount }),
      'Category budget saved',
      "Couldn't save the category budget"
    )
  }

  // While another month loads, the old one must not pass for it
  const current = data?.key === key ? data : null
  return {
    details: current?.details ?? null,
    allocations: current?.allocations ?? [],
    isLoading: !current && !hasFailed,
    hasFailed: hasFailed && !current,
    retry: () => {
      setHasFailed(false)
      setAttempt((n) => n + 1)
    },
    saveBudget,
    copyLastBudget,
    saveAllocation,
  }
}
