import moment from 'moment'

// Day helpers. Records are stored by UTC calendar day while "today" is the
// user's own day, so everything here works on YYYY-MM-DD strings.

export const DAY_FORMAT = 'YYYY-MM-DD'

export const todayKey = (): string => moment().format(DAY_FORMAT)
export const dayKey = (value: string | Date): string => moment.utc(value).format(DAY_FORMAT)

/** Whole days from today: 0 today, 1 tomorrow, -1 yesterday. */
export const daysFromToday = (value: string | Date): number =>
  moment(dayKey(value)).diff(moment(todayKey()), 'days')

/** "today", "tomorrow", "in 5 days", "3 days ago" */
export const relativeDay = (value: string | Date): string => {
  const days = daysFromToday(value)
  if (days === 0) return 'today'
  if (days === 1) return 'tomorrow'
  if (days === -1) return 'yesterday'
  return days > 0 ? `in ${days} days` : `${-days} days ago`
}

/** "12 Jan", with the year only when it isn't this one. */
export const shortDate = (value: string | Date): string => {
  const date = moment.utc(value)
  return date.format(date.year() === moment().year() ? 'D MMM' : 'D MMM YYYY')
}

/**
 * Whether a record knows its time of day. Ones added for a past date, or
 * logged by a repeat, are stamped at exact UTC midnight or noon instead.
 */
export const hasClockTime = (date: moment.MomentInput): boolean => {
  const utc = moment.utc(date)
  return !(utc.minutes() === 0 && utc.seconds() === 0 && utc.milliseconds() === 0 && utc.hours() % 12 === 0)
}
