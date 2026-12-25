import React, { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { Menu, Moon, Plus, Sun } from 'lucide-react'
import logo from '../assets/tracero_logo.png'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { logout, selectUser } from '@/feature-component/auth/userSlice'
import { openAdd } from '@/store/uiSlice'
import { useTheme } from '@/hooks/useTheme'
import type { AppDispatch } from '@/store/store'
import UserMenu from './UserMenu'
import { NAV_ITEMS, addTypeFor } from './navItems'

// Homepage section anchors (h2 ids get scroll-margin for the sticky nav)
const HOME_LINKS = [
  { label: "What's inside", href: '#toolkit-heading' },
  { label: 'How it works', href: '#how-it-works-heading' },
  { label: 'In practice', href: '#day-heading' },
]

// The white logo PNG recolored with the brand gradient through a CSS mask
const logoMask: React.CSSProperties = {
  aspectRatio: '558 / 502',
  WebkitMask: `url(${logo}) center / contain no-repeat`,
  mask: `url(${logo}) center / contain no-repeat`,
}

const iconButton = 'flex h-10 w-10 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-foreground/10'

const Navbar: React.FC = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)
  const user = useSelector(selectUser)
  const dispatch = useDispatch<AppDispatch>()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { resolvedTheme, toggleTheme } = useTheme()

  const isLoggedIn = Boolean(user.token)
  const isHome = pathname === '/home' || pathname === '/'
  const isDark = resolvedTheme === 'dark'

  // Transparent at the top, solid once content scrolls under it
  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const handleLogout = () => {
    dispatch(logout())
    navigate('/')
  }

  const themeButton = (
    <button type="button" onClick={toggleTheme} aria-label={isDark ? 'Use light mode' : 'Use dark mode'} className={iconButton}>
      {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </button>
  )

  return (
    <nav
      aria-label="Site"
      className={`sticky top-0 z-40 border-b transition-[background-color,border-color] duration-300 ${
        isScrolled ? 'border-border/60 bg-background/85 backdrop-blur-md' : 'border-transparent bg-transparent'
      }`}
    >
      <div className={`mx-auto flex h-14 items-center justify-between px-4 md:h-16 ${isHome ? 'max-w-7xl sm:px-6 lg:px-12' : 'max-w-6xl lg:px-8'}`}>
        <div className="flex items-center gap-6 lg:gap-10">
          <Link to="/home" className="flex items-center gap-2.5">
            <span role="img" aria-label="Tracero" className="block h-6 bg-gradient-to-r from-primary to-accent sm:h-7" style={logoMask} />
            <span aria-hidden className="text-base font-extrabold tracking-tight text-foreground sm:text-lg">Tracero</span>
          </Link>

          {isLoggedIn && !isHome ? (
            <div className="hidden items-center gap-1 md:flex">
              {NAV_ITEMS.map(({ to, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                      isActive ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground'
                    }`
                  }
                >
                  {label}
                </NavLink>
              ))}
            </div>
          ) : isHome ? (
            <div className="hidden items-center gap-6 md:flex">
              {HOME_LINKS.map((link) => (
                <a key={link.href} href={link.href} className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
                  {link.label}
                </a>
              ))}
            </div>
          ) : null}
        </div>

        {isLoggedIn ? (
          <div className="flex items-center gap-3">
            {isHome ? (
              <Button asChild className="rounded-xl font-semibold">
                <Link to="/dashboard">Open app</Link>
              </Button>
            ) : (
              <button
                type="button"
                title="Add (N)"
                onClick={() => dispatch(openAdd(addTypeFor(pathname)))}
                className="hidden h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground transition-colors hover:bg-accent md:inline-flex"
              >
                <Plus className="h-4 w-4" strokeWidth={2.6} />
                Add
              </button>
            )}
            <UserMenu onLogOut={handleLogout} />
          </div>
        ) : (
          <>
            <div className="hidden items-center gap-3 md:flex">
              {themeButton}
              <Button asChild variant="ghost" className="font-medium text-foreground/90 hover:bg-foreground/10 hover:text-foreground">
                <Link to="/auth?mode=signin">Sign in</Link>
              </Button>
              <Button asChild className="rounded-xl font-semibold">
                <Link to="/auth?mode=signup">Get started</Link>
              </Button>
            </div>
            <div className="flex items-center md:hidden">
              {themeButton}
              <Sheet open={isMenuOpen} onOpenChange={setIsMenuOpen}>
                <SheetTrigger aria-label="Open menu" className={iconButton}>
                  <Menu className="h-6 w-6" />
                </SheetTrigger>
                <SheetContent side="right" className="flex flex-col gap-3 border-l border-border bg-background p-6">
                  <SheetHeader>
                    <SheetTitle className="text-xl font-bold">Menu</SheetTitle>
                  </SheetHeader>
                  {isHome && (
                    <div className="mb-2 flex flex-col border-b border-border py-4">
                      {HOME_LINKS.map((link) => (
                        <a key={link.href} href={link.href} onClick={() => setIsMenuOpen(false)} className="py-2.5 text-base font-medium text-foreground">
                          {link.label}
                        </a>
                      ))}
                    </div>
                  )}
                  <Button asChild className="h-12 w-full rounded-xl font-semibold" onClick={() => setIsMenuOpen(false)}>
                    <Link to="/auth?mode=signup">Get started</Link>
                  </Button>
                  <Button asChild variant="outline" className="h-12 w-full rounded-xl font-semibold" onClick={() => setIsMenuOpen(false)}>
                    <Link to="/auth?mode=signin">Sign in</Link>
                  </Button>
                </SheetContent>
              </Sheet>
            </div>
          </>
        )}
      </div>
    </nav>
  )
}

export default Navbar
