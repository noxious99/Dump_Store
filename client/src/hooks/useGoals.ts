import { useCallback, useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { toast } from 'sonner'
import axiosInstance from '@/utils/axiosInstance'
import { errorMessage } from '@/utils/apiError'
import { celebrate } from '@/utils/celebrate'
import { dayKey, todayKey } from '@/utils/dates'
import { fmtAmount } from '@/utils/money'
import { useCurrency } from '@/hooks/useCurrency'
import { selectDataVersion } from '@/store/uiSlice'
import type { Goal, GoalPayload, Task, TaskPayload } from '@/types/goal'

/** Goals and everything that can be done to them, shared by Home and Goals. */
export const useGoals = () => {
  const { symbol } = useCurrency()
  const dataVersion = useSelector(selectDataVersion)
  const [goals, setGoals] = useState<Goal[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [hasFailed, setHasFailed] = useState(false)

  const refetch = useCallback(async () => {
    try {
      const { data } = await axiosInstance.get('/v1/goals')
      setGoals(data?.goals ?? [])
      setHasFailed(false)
    } catch {
      setHasFailed(true)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void refetch()
  }, [refetch, dataVersion])

  const replace = (goal: Goal) => setGoals((list) => list.map((g) => (g._id === goal._id ? goal : g)))

  const run = async (work: () => Promise<void>, fallback: string): Promise<boolean> => {
    try {
      await work()
      return true
    } catch (error) {
      toast.error(errorMessage(error, fallback))
      return false
    }
  }

  const finished = (title: string) => {
    celebrate()
    toast.success(`${title} is done`)
  }

  const removeContribution = (goalId: string, contributionId: string) =>
    run(async () => {
      const { data } = await axiosInstance.delete(`/v1/goals/${goalId}/contributions/${contributionId}`)
      replace(data.goal)
    }, "Couldn't remove that")

  const addMoney = (goal: Goal, amount: number, note?: string) =>
    run(async () => {
      const before = new Set(goal.contributions.map((c) => c._id))
      const { data } = await axiosInstance.post(`/v1/goals/${goal._id}/contributions`, { amount, note })
      const updated = data.goal as Goal
      replace(updated)
      if (data.justReached) return finished(goal.title)
      const added = updated.contributions.find((c) => !before.has(c._id))
      toast.success(
        amount > 0 ? `${symbol}${fmtAmount(amount)} added to ${goal.title}` : `${symbol}${fmtAmount(-amount)} taken out of ${goal.title}`,
        {
          description: updated.progress.remaining ? `${symbol}${fmtAmount(updated.progress.remaining)} to go` : undefined,
          action: added
            ? { label: 'Undo', onClick: () => void removeContribution(goal._id, added._id) }
            : undefined,
        }
      )
    }, "Couldn't update your savings")

  /** Shows the tick right away and puts it back if the server says no. */
  const toggleHabit = async (goal: Goal, task: Task, day = todayKey()) => {
    const isDone = task.completedDates.some((d) => dayKey(d) === day)
    const completedDates = isDone
      ? task.completedDates.filter((d) => dayKey(d) !== day)
      : [...task.completedDates, `${day}T00:00:00.000Z`]
    const setDates = (dates: string[]) =>
      setGoals((list) =>
        list.map((g) =>
          g._id !== goal._id ? g : { ...g, tasks: g.tasks.map((t) => (t._id === task._id ? { ...t, completedDates: dates } : t)) }
        )
      )
    setDates(completedDates)
    const saved = await run(async () => {
      await axiosInstance.post(`/v1/goals/${goal._id}/tasks/${task._id}/toggle`, { date: day })
    }, "Couldn't save that")
    if (saved) void refetch() // progress is worked out on the server
    else setDates(task.completedDates)
  }

  const toggleStep = async (goal: Goal, stepId: string) => {
    const step = goal.steps.find((s) => s._id === stepId)
    if (!step) return
    const isCompleted = !step.isCompleted
    replace({ ...goal, steps: goal.steps.map((s) => (s._id === stepId ? { ...s, isCompleted } : s)) })
    const saved = await run(async () => {
      const { data } = await axiosInstance.patch(`/v1/goals/${goal._id}/steps/${stepId}`, { isCompleted })
      replace(data.goal)
    }, "Couldn't save that")
    if (!saved) replace(goal)
  }

  const addStep = (goal: Goal, title: string) =>
    run(async () => {
      const { data } = await axiosInstance.post(`/v1/goals/${goal._id}/steps`, { title })
      replace(data.goal)
    }, "Couldn't add the step")

  const removeStep = (goal: Goal, stepId: string) =>
    run(async () => {
      const { data } = await axiosInstance.delete(`/v1/goals/${goal._id}/steps/${stepId}`)
      replace(data.goal)
    }, "Couldn't remove the step")

  const addHabit = (goal: Goal, payload: TaskPayload) =>
    run(async () => {
      await axiosInstance.post(`/v1/goals/${goal._id}/tasks`, payload)
      await refetch()
    }, "Couldn't add the habit")

  const removeHabit = (goal: Goal, taskId: string) =>
    run(async () => {
      await axiosInstance.delete(`/v1/goals/${goal._id}/tasks/${taskId}`)
      await refetch()
      toast.success('Habit removed')
    }, "Couldn't remove the habit")

  const setCompleted = (goal: Goal, isCompleted: boolean) =>
    run(async () => {
      await axiosInstance.patch(`/v1/goals/${goal._id}`, { isCompleted })
      await refetch()
      if (isCompleted) finished(goal.title)
      else toast.success('Goal reopened')
    }, "Couldn't update the goal")

  /** Throws, so the form can show what went wrong. */
  const updateGoal = async (goal: Goal, payload: GoalPayload) => {
    await axiosInstance.patch(`/v1/goals/${goal._id}`, payload)
    await refetch()
    toast.success('Goal updated')
  }

  const deleteGoal = (goal: Goal) =>
    run(async () => {
      await axiosInstance.delete(`/v1/goals/${goal._id}`)
      setGoals((list) => list.filter((g) => g._id !== goal._id))
      toast.success('Goal deleted')
    }, "Couldn't delete the goal")

  return {
    goals, isLoading, hasFailed, refetch,
    addMoney, removeContribution, toggleHabit, toggleStep, addStep, removeStep,
    addHabit, removeHabit, setCompleted, updateGoal, deleteGoal,
  }
}

export type GoalActions = ReturnType<typeof useGoals>
