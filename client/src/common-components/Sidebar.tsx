import React from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { ChevronsUpDown, Plus } from 'lucide-react'
import { logout, selectUser } from '@/feature-component/auth/userSlice'
import { openAdd } from '@/store/uiSlice'
import type { AppDispatch } from '@/store/store'
import Logo from './Logo'
import UserMenu from './UserMenu'
import { NAV_ITEMS, addTypeFor } from './navItems'

/** Wide screens only: the tab bar turned on its side, with Add on top. */
const Sidebar: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const user = useSelector(selectUser)

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-border bg-card px-3 pb-3 pt-5 xl:flex">
      <Link to="/home" className="px-3">
        <Logo />
      </Link>

      <button
        type="button"
        onClick={() => dispatch(openAdd(addTypeFor(pathname)))}
        className="mt-7 flex h-12 items-center gap-2.5 rounded-xl bg-primary px-3.5 text-sm font-bold text-primary-foreground transition-colors hover:bg-accent"
      >
        <Plus className="h-5 w-5" strokeWidth={2.6} />
        Add
        <kbd aria-hidden className="ml-auto rounded-md bg-white/20 px-1.5 py-0.5 font-sans text-xs font-semibold">N</kbd>
      </button>

      <nav aria-label="Main" className="mt-5 space-y-1">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-semibold transition-colors ${
                isActive ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-grey-x100 hover:text-foreground'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon className={`h-5 w-5 ${isActive ? 'fill-primary/15' : ''}`} strokeWidth={isActive ? 2.3 : 2} />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto">
        <UserMenu
          side="top"
          onLogOut={() => {
            dispatch(logout())
            navigate('/')
          }}
          triggerClassName="flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-grey-x100"
        >
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-bold capitalize">{user.name || user.username}</span>
            <span className="block truncate text-xs text-muted-foreground">{user.email}</span>
          </span>
          <ChevronsUpDown className="h-4 w-4 shrink-0 text-muted-foreground" />
        </UserMenu>
      </div>
    </aside>
  )
}

export default Sidebar
