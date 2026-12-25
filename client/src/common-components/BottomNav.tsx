import React from 'react'
import { useDispatch } from 'react-redux'
import { NavLink, useLocation } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { openAdd } from '@/store/uiSlice'
import type { AppDispatch } from '@/store/store'
import { NAV_ITEMS, addTypeFor, type NavItem } from './navItems'

const Tab: React.FC<{ item: NavItem }> = ({ item: { to, label, icon: Icon } }) => (
  <NavLink to={to} className="flex flex-1 flex-col items-center justify-center gap-1 active:opacity-70">
    {({ isActive }) => (
      <>
        <Icon
          className={`h-6 w-6 ${isActive ? 'fill-primary/15 text-primary' : 'text-muted-foreground'}`}
          strokeWidth={isActive ? 2.3 : 1.9}
        />
        <span className={`text-[11px] leading-none ${isActive ? 'font-bold text-primary' : 'font-medium text-muted-foreground'}`}>
          {label}
        </span>
      </>
    )}
  </NavLink>
)

/**
 * Phone tab bar with Add in the middle, where the thumb already is. Add opens
 * on the type that matches the section being viewed.
 */
const BottomNav: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>()
  const { pathname } = useLocation()

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <div className="mx-auto flex h-16 max-w-lg items-stretch px-1">
        {NAV_ITEMS.slice(0, 2).map((item) => <Tab key={item.to} item={item} />)}
        <div className="flex flex-1 items-center justify-center">
          <button
            type="button"
            aria-label="Add"
            onClick={() => dispatch(openAdd(addTypeFor(pathname)))}
            className="flex h-13 w-13 items-center justify-center rounded-2xl bg-primary text-primary-foreground transition-transform active:scale-90"
          >
            <Plus className="h-7 w-7" strokeWidth={2.4} />
          </button>
        </div>
        {NAV_ITEMS.slice(2).map((item) => <Tab key={item.to} item={item} />)}
      </div>
    </nav>
  )
}

export default BottomNav
