import type { Goal } from '@/types/goal'
import type { Iou } from '@/types/iou'
import type { RecurringRule } from '@/types/expenseTracker'
import { daysFromToday } from './dates'
import { isOpenIou } from './ious'

// What needs attention soon, pulled together from every tracker.
// Framework-agnostic: data in, data out.

export type UpcomingItem = { id: string; days: number } & (
  | { kind: 'bill'; rule: RecurringRule }
  | { kind: 'iou'; iou: Iou }
  | { kind: 'goal'; goal: Goal }
)

const BILL_DAYS = 7
const IOU_DAYS = 7
const GOAL_DAYS = 14

export const upcomingItems = (rules: RecurringRule[], ious: Iou[], goals: Goal[]): UpcomingItem[] => {
  const items: UpcomingItem[] = []
  for (const rule of rules) {
    // Daily rules would sit here every day without saying anything new
    if (!rule.isActive || rule.frequency === 'daily' || rule.frequency === 'weekdays') continue
    const days = daysFromToday(rule.nextRunDate)
    if (days >= 0 && days <= BILL_DAYS) items.push({ id: rule._id, kind: 'bill', days, rule })
  }
  for (const iou of ious) {
    if (!isOpenIou(iou) || !iou.expectedPaybackDate) continue
    const days = daysFromToday(iou.expectedPaybackDate)
    if (days <= IOU_DAYS) items.push({ id: iou._id, kind: 'iou', days, iou })
  }
  for (const goal of goals) {
    if (goal.isCompleted || !goal.targetDate) continue
    const days = daysFromToday(goal.targetDate)
    if (days <= GOAL_DAYS) items.push({ id: goal._id, kind: 'goal', days, goal })
  }
  return items.sort((a, b) => a.days - b.days)
}
