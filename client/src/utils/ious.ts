import type { Iou } from '@/types/iou'
import { dayKey, relativeDay, shortDate } from './dates'
import { fmtAmount } from './money'

// Everything the IOU screens work out from the raw list. Framework-agnostic.

export const isOpenIou = (iou: Iou): boolean => iou.status === 'pending' || iou.status === 'partial'

export const remainingOf = (iou: Iou): number =>
  isOpenIou(iou) ? iou.amountRemaining ?? Math.max(iou.amount - (iou.amountPaid || 0), 0) : 0

/** Positive when they owe you. */
const signed = (iou: Iou) => (iou.type === 'lent' ? remainingOf(iou) : -remainingOf(iou))

export interface PersonBalance {
  key: string
  name: string
  phone: string
  net: number
  open: Iou[]
  all: Iou[]
  overdue: number
  /** Soonest payback date among what's open. */
  nextDue: string | null
}

const personKey = (name: string) => name.trim().toLowerCase()

/** One balance per person, however many IOUs there are between you. */
export const balancesByPerson = (ious: Iou[]): PersonBalance[] => {
  const people = new Map<string, Iou[]>()
  for (const iou of ious) {
    const key = personKey(iou.counterpartyName)
    people.set(key, [...(people.get(key) ?? []), iou])
  }
  return [...people.entries()]
    .map(([key, all]) => {
      const open = all.filter(isOpenIou)
      const dues = open.map((i) => i.expectedPaybackDate).filter((d): d is string => Boolean(d)).sort()
      return {
        key,
        name: all[0].counterpartyName.trim(),
        phone: all.find((i) => i.counterpartyPhone)?.counterpartyPhone ?? '',
        net: Math.round(open.reduce((sum, i) => sum + signed(i), 0) * 100) / 100,
        open,
        all,
        overdue: open.filter((i) => i.isOverdue).length,
        nextDue: dues[0] ?? null,
      }
    })
    .sort((a, b) => Number(b.open.length > 0) - Number(a.open.length > 0) || b.overdue - a.overdue || Math.abs(b.net) - Math.abs(a.net))
}

export interface IouTotals {
  owedToYou: number
  youOwe: number
  net: number
  overdue: number
}

export const totalsOf = (ious: Iou[]): IouTotals => {
  const open = ious.filter(isOpenIou)
  const add = (type: Iou['type']) => open.filter((i) => i.type === type).reduce((sum, i) => sum + remainingOf(i), 0)
  const owedToYou = add('lent')
  const youOwe = add('borrowed')
  return { owedToYou, youOwe, net: owedToYou - youOwe, overdue: open.filter((i) => i.isOverdue).length }
}

/** "Overdue since 3 Dec", "Due in 4 days", "Lent 12 Nov". */
export const iouDueLine = (iou: Iou): string => {
  if (iou.status === 'settled') return `Settled ${shortDate(iou.actualPaybackDate || iou.updatedAt)}`
  if (iou.status === 'cancelled') return 'Written off'
  if (iou.expectedPaybackDate) {
    return iou.isOverdue ? `Was due ${shortDate(iou.expectedPaybackDate)}` : `Due ${relativeDay(iou.expectedPaybackDate)}`
  }
  return `${iou.type === 'lent' ? 'Lent' : 'Borrowed'} ${shortDate(iou.transactionDate)}`
}

/** Oldest due first, then newest. */
export const byUrgency = (a: Iou, b: Iou): number => {
  if (a.expectedPaybackDate && b.expectedPaybackDate) return a.expectedPaybackDate.localeCompare(b.expectedPaybackDate)
  if (a.expectedPaybackDate || b.expectedPaybackDate) return a.expectedPaybackDate ? -1 : 1
  return dayKey(b.transactionDate).localeCompare(dayKey(a.transactionDate))
}

/** A polite nudge, ready to send. */
export const reminderText = (name: string, amount: number, symbol: string, iou?: Iou): string => {
  const what = iou?.note ? ` for ${iou.note}` : ''
  const when = iou ? ` from ${shortDate(iou.transactionDate)}` : ''
  return `Hi ${name.split(' ')[0]}, a quick reminder about the ${symbol}${fmtAmount(amount)}${what}${when}. Can you send it when you get a chance? Thanks!`
}

/** A number wa.me accepts, or null when the country can't be told. */
export const whatsappNumber = (phone: string | null | undefined, currency: string): string | null => {
  if (!phone) return null
  const digits = phone.replace(/\D/g, '')
  if (phone.trim().startsWith('+') && digits.length >= 9) return digits
  if (digits.startsWith('00')) return digits.slice(2)
  if (currency === 'BDT') {
    if (/^01\d{9}$/.test(digits)) return `88${digits}`
    if (/^8801\d{9}$/.test(digits)) return digits
  }
  return null
}
