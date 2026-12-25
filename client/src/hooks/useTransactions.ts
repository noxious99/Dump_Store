import { useCallback, useState } from 'react'
import { useDispatch } from 'react-redux'
import { toast } from 'sonner'
import axiosInstance from '@/utils/axiosInstance'
import { errorMessage } from '@/utils/apiError'
import { fmtAmount } from '@/utils/money'
import { recordCategoryUse } from '@/utils/categoryUsage'
import { promptKey, wasPromptShown, markPromptShown } from '@/utils/recurringPrompt'
import { useCurrency } from '@/hooks/useCurrency'
import { dataChanged } from '@/store/uiSlice'
import type { AppDispatch } from '@/store/store'
import type {
  ExpensePayload,
  ExpenseRecord,
  IncomePayload,
  LedgerEdit,
  LedgerEntry,
  RecurringRulePayload,
  SplitPayload,
} from '@/types/expenseTracker'

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const describeRepeat = ({ frequency, daysOfWeek }: RecurringRulePayload): string => {
  if (frequency === 'monthly') return 'every month'
  if (frequency === 'weekly') return 'every week'
  if (daysOfWeek && daysOfWeek.length < 7) {
    const names = [1, 2, 3, 4, 5, 6, 0].filter((d) => daysOfWeek.includes(d)).map((d) => DAY_NAMES[d])
    return `every ${names.join(', ')}`
  }
  return 'every day'
}

/**
 * Every way money gets recorded, with the same feedback everywhere: a toast
 * that says what was saved, an Undo, and a refresh of whatever is on screen.
 * Each call resolves to true when it saved.
 */
export const useTransactions = () => {
  const dispatch = useDispatch<AppDispatch>()
  const { symbol, currency } = useCurrency()
  const [isSaving, setIsSaving] = useState(false)

  const run = useCallback(async (work: () => Promise<void>, fallback: string): Promise<boolean> => {
    setIsSaving(true)
    try {
      await work()
      dispatch(dataChanged())
      return true
    } catch (error) {
      toast.error(errorMessage(error, fallback))
      return false
    } finally {
      setIsSaving(false)
    }
  }, [dispatch])

  const undo = useCallback((urls: string[]) => ({
    label: 'Undo',
    onClick: () => {
      void run(async () => {
        await Promise.all(urls.map((url) => axiosInstance.delete(url)))
        toast.success('Removed')
      }, "Couldn't undo that")
    },
  }), [run])

  const createRule = useCallback((payload: RecurringRulePayload) =>
    run(async () => {
      await axiosInstance.post('/v1/expenses/recurring', payload)
      toast.success(`This will repeat ${describeRepeat(payload)}`)
    }, "Couldn't set up the repeat"), [run])

  const addExpense = useCallback((
    payload: ExpensePayload,
    options: { categoryName?: string; rule?: RecurringRulePayload } = {}
  ) =>
    run(async () => {
      const { data: created } = await axiosInstance.post<ExpenseRecord>('/v1/expenses', payload)
      recordCategoryUse(payload.categoryId)
      if (options.rule) await axiosInstance.post('/v1/expenses/recurring', options.rule)

      const what = created.note || options.categoryName || 'Expense'
      toast.success(`${symbol}${fmtAmount(created.amount)} logged`, {
        description: options.rule ? `${what}, repeating ${describeRepeat(options.rule)}` : what,
        action: options.rule ? undefined : undo([`/v1/expenses/${created._id}`]),
      })

      // The server saw a similar expense last month. Offered once a month per
      // category and amount, and never right after the user set a repeat.
      if (!created.recurringSuggestion || options.rule) return
      const key = promptKey(created.category._id, created.amount)
      if (wasPromptShown(key)) return
      markPromptShown(key)
      toast('You logged this last month too. Add it automatically every month?', {
        duration: 10000,
        action: {
          label: 'Yes',
          onClick: () => void createRule({
            kind: 'expense',
            amount: created.amount,
            categoryId: created.category._id,
            note: created.note,
            frequency: 'monthly',
          }),
        },
      })
    }, "Couldn't save the expense"), [run, symbol, undo, createRule])

  const addIncome = useCallback((payload: IncomePayload, options: { rule?: RecurringRulePayload } = {}) =>
    run(async () => {
      const { data: created } = await axiosInstance.post('/v1/expenses/add-income', payload)
      if (options.rule) await axiosInstance.post('/v1/expenses/recurring', options.rule)
      toast.success(`${symbol}${fmtAmount(created.amount)} income added`, {
        description: options.rule ? `Repeating ${describeRepeat(options.rule)}` : undefined,
        action: options.rule ? undefined : undo([`/v1/expenses/income/${created._id}`]),
      })
    }, "Couldn't save the income"), [run, symbol, undo])

  const splitBill = useCallback((payload: Omit<SplitPayload, 'currency'>) =>
    run(async () => {
      const { data } = await axiosInstance.post('/v1/expenses/split', { ...payload, currency })
      recordCategoryUse(payload.categoryId)
      const owed = payload.people.reduce((sum, p) => sum + p.amount, 0)
      const urls = [
        ...(data.expense ? [`/v1/expenses/${data.expense._id}`] : []),
        ...data.ious.map((iou: { _id: string }) => `/v1/iou/${iou._id}`),
      ]
      toast.success(`Split saved. You're owed ${symbol}${fmtAmount(owed)}`, {
        description: payload.people.map((p) => p.name).join(', '),
        action: undo(urls),
      })
    }, "Couldn't split the bill"), [run, symbol, currency, undo])

  const updateEntry = useCallback(({ kind, record }: LedgerEntry, { group, ...edit }: LedgerEdit) =>
    run(async () => {
      if (kind === 'expense') await axiosInstance.patch(`/v1/expenses/${record._id}`, { ...edit, categoryId: group })
      else await axiosInstance.patch(`/v1/expenses/income/${record._id}`, { ...edit, source: group })
      toast.success('Changes saved')
    }, "Couldn't save the changes"), [run])

  const deleteEntry = useCallback(({ kind, record }: LedgerEntry) =>
    run(async () => {
      await axiosInstance.delete(kind === 'expense' ? `/v1/expenses/${record._id}` : `/v1/expenses/income/${record._id}`)
      toast.success(kind === 'expense' ? 'Expense deleted' : 'Income deleted')
    }, "Couldn't delete that"), [run])

  return { isSaving, addExpense, addIncome, splitBill, createRule, updateEntry, deleteEntry }
}
