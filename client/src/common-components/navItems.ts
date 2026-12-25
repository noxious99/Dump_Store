import { Handshake, House, Target, Wallet, type LucideIcon } from 'lucide-react'
import type { AddType } from '@/store/uiSlice'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  /** What Add opens on while this section is on screen. */
  adds: AddType
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Home', icon: House, adds: 'expense' },
  { to: '/expense-tracker', label: 'Expenses', icon: Wallet, adds: 'expense' },
  { to: '/goals-tracker', label: 'Goals', icon: Target, adds: 'goal' },
  { to: '/iou-tracker', label: 'IOUs', icon: Handshake, adds: 'iou' },
]

export const addTypeFor = (pathname: string): AddType =>
  NAV_ITEMS.find((item) => pathname.startsWith(item.to))?.adds ?? 'expense'
