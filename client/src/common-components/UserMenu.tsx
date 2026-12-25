import React from 'react'
import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { LogOut, Moon, Sun, UserRound } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { selectUser } from '@/feature-component/auth/userSlice'
import { useTheme } from '@/hooks/useTheme'

const getInitials = (name: string, email: string) =>
  name
    ? name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : (email[0] ?? 'U').toUpperCase()

const itemClass = 'h-11 cursor-pointer gap-3 rounded-lg px-3 text-sm font-medium focus:bg-grey-x100 focus:text-foreground md:h-10'

interface UserMenuProps {
  onLogOut: () => void
  side?: 'top' | 'bottom'
  triggerClassName?: string
  /** Shown beside the avatar, inside the button. */
  children?: React.ReactNode
}

/** Avatar button with the account menu, same on phone and desktop. */
const UserMenu: React.FC<UserMenuProps> = ({ onLogOut, side = 'bottom', triggerClassName = 'rounded-full', children }) => {
  const user = useSelector(selectUser)
  const { resolvedTheme, toggleTheme } = useTheme()
  const name = user.name || user.username
  const isDark = resolvedTheme === 'dark'

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger aria-label="Account menu" className={`outline-offset-2 ${triggerClassName}`}>
        <Avatar className="h-9 w-9">
          <AvatarImage src={user.avatar} alt="" />
          <AvatarFallback className="bg-primary/10 text-sm font-bold text-primary">
            {getInitials(name, user.email)}
          </AvatarFallback>
        </Avatar>
        {children}
      </DropdownMenuTrigger>
      <DropdownMenuContent side={side} align="end" sideOffset={8} className="w-60 rounded-xl border-border bg-card p-1.5 text-foreground shadow-lg">
        <DropdownMenuLabel className="px-3 py-2">
          <span className="block truncate text-sm font-bold">{name}</span>
          <span className="block truncate text-xs font-normal text-muted-foreground">{user.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className={itemClass}>
          <Link to="/profile">
            <UserRound className="h-4 w-4" />
            Profile and settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          className={itemClass}
          onSelect={(e) => {
            e.preventDefault() // stay open, so the change can be seen and undone
            toggleTheme()
          }}
        >
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          {isDark ? 'Light mode' : 'Dark mode'}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem className={itemClass} onSelect={onLogOut}>
          <LogOut className="h-4 w-4" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export default UserMenu
