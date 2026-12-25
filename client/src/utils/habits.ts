import moment from 'moment'
import type { Task } from '@/types/goal'
import { DAY_FORMAT, dayKey, todayKey } from './dates'

// Habit maths on the user's own calendar day. Framework-agnostic.

const PERIOD = { Daily: 'day', Weekly: 'isoWeek', Monthly: 'month' } as const
const STEP = { Daily: 'days', Weekly: 'weeks', Monthly: 'months' } as const

const doneKeys = (task: Task): string[] => (task.completedDates ?? []).map(dayKey)

export const isDoneOn = (task: Task, key: string): boolean => doneKeys(task).includes(key)

/** Kept at least once in the day, week or month that contains `date`. */
const isKeptIn = (task: Task, date: moment.Moment): boolean =>
  doneKeys(task).some((key) => moment(key).isSame(date, PERIOD[task.type]))

export const isActiveOn = (task: Task, key: string): boolean =>
  dayKey(task.startDate) <= key && (!task.repeatUntil || dayKey(task.repeatUntil) >= key)

/** Still to do in the current day, week or month. */
export const isDue = (task: Task): boolean => isActiveOn(task, todayKey()) && !isKeptIn(task, moment())

/** Belongs on today's list: due, or ticked today so it can be unticked. */
export const isForToday = (task: Task): boolean => isDue(task) || isDoneOn(task, todayKey())

/**
 * Periods kept in a row. The current one only adds to the run; not having done
 * it yet doesn't break the streak.
 */
export const habitStreak = (task: Task): number => {
  const cursor = moment()
  let streak = isKeptIn(task, cursor) ? 1 : 0
  cursor.subtract(1, STEP[task.type])
  while (isKeptIn(task, cursor)) {
    streak += 1
    cursor.subtract(1, STEP[task.type])
  }
  return streak
}

const UNIT = { Daily: 'day', Weekly: 'week', Monthly: 'month' } as const

/** "5 day streak", or how often it repeats when there's no streak yet. */
export const habitStatus = (task: Task): string => {
  const streak = habitStreak(task)
  if (task.type !== 'Daily' && isKeptIn(task, moment())) {
    return `Done this ${UNIT[task.type]}${streak >= 2 ? `, ${streak} in a row` : ''}`
  }
  if (streak >= 2) return `${streak} ${UNIT[task.type]} streak`
  return { Daily: 'Every day', Weekly: 'Once a week', Monthly: 'Once a month' }[task.type]
}

/** The last seven days, oldest first, for the week strip. */
export const lastWeek = (task: Task): { key: string; letter: string; isDone: boolean; isActive: boolean }[] =>
  Array.from({ length: 7 }, (_, i) => {
    const day = moment().subtract(6 - i, 'days')
    const key = day.format(DAY_FORMAT)
    return { key, letter: day.format('dd')[0], isDone: isDoneOn(task, key), isActive: isActiveOn(task, key) }
  })
