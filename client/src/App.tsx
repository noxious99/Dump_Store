import React, { Suspense, lazy, useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation, useSearchParams } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { Toaster, toast } from 'sonner'
import Navbar from './common-components/Navbar'
import BottomNav from './common-components/BottomNav'
import Footer from './common-components/Footer'
import ErrorBoundary from './common-components/ErrorBoundary'
import Sidebar from './common-components/Sidebar'
import SyncBar from './common-components/SyncBar'
import { addTypeFor } from './common-components/navItems'
import HomeRedirect from './feature-component/auth/HomeRedirect'
import ProtectedRoutes from './feature-component/auth/ProtectedRoutes'
import { logout, rehydrateUser, renewSession, selectUser } from './feature-component/auth/userSlice'
import { openAdd, type AddType } from './store/uiSlice'
import type { AppDispatch } from './store/store'
import { useTheme } from '@/hooks/useTheme'
import { setUnauthorizedHandler } from '@/utils/axiosInstance'

// Each section is its own chunk, so the homepage doesn't ship the whole app
const pages = {
  dashboard: () => import('./pages/Dashboard-Page'),
  expenses: () => import('./pages/ExpenseTracker-Page'),
  goals: () => import('./pages/GoalsTracker-Page'),
  iou: () => import('./pages/IouTracker-Page'),
  profile: () => import('./pages/Profile-Page'),
  add: () => import('./feature-component/add/AddSheet'),
}
const Dashboard = lazy(pages.dashboard)
const ExpenseTracker = lazy(pages.expenses)
const GoalsTracker = lazy(pages.goals)
const IouTracker = lazy(pages.iou)
const Profile = lazy(pages.profile)
const AddSheet = lazy(pages.add)
const Home = lazy(() => import('./pages/Home-Page'))
const Auth = lazy(() => import('./pages/Auth-Page'))
const ResetPassword = lazy(() => import('./pages/ResetPassword-Page'))
const ExpenseTrackerPreview = lazy(() => import('./pages/ExpenseTracker-Preview'))

// Sections behind login: tab bar and tinted canvas, no marketing footer.
const APP_ROUTES = ['/dashboard', '/expense-tracker', '/goals-tracker', '/iou-tracker', '/profile']
const ADD_TYPES: AddType[] = ['expense', 'income', 'goal', 'iou']

const AppContent: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>()
  const { pathname } = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const user = useSelector(selectUser)
  // Applies the .dark class at the root so theming works on every route
  const { resolvedTheme } = useTheme()

  const isLoggedIn = Boolean(user.token)
  const isAppRoute = APP_ROUTES.some((route) => pathname.startsWith(route))
  // Auth is a focused flow: no navbar or footer, the page carries its own logo
  const isFocusedFlow = pathname.startsWith('/auth') || pathname.startsWith('/reset-password')
  const inApp = isLoggedIn && isAppRoute

  useEffect(() => {
    // Many requests can fail together; only the first one should say so
    setUnauthorizedHandler(() => {
      if (!localStorage.getItem('ACCESS_TOKEN')) return
      dispatch(logout())
      toast.error('Your session ended. Sign in to continue')
    })
    void dispatch(rehydrateUser()).then(() => dispatch(renewSession(false)))
  }, [dispatch])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  // Fetch the other sections once the first is up, so tabs switch instantly
  useEffect(() => {
    if (!inApp) return
    const timer = window.setTimeout(() => Object.values(pages).forEach((load) => void load()), 1500)
    return () => window.clearTimeout(timer)
  }, [inApp])

  // ?add=expense opens the Add sheet, for home screen shortcuts and links
  // ?shared= carries text sent from another app's share menu
  const requestedAdd = searchParams.get('add')
  const sharedText = searchParams.get('shared')
  useEffect(() => {
    if (!inApp || (!requestedAdd && !sharedText)) return
    const type = ADD_TYPES.find((t) => t === requestedAdd)
    if (sharedText) dispatch(openAdd({ type: 'expense', text: sharedText }))
    else if (type) dispatch(openAdd(type))
    setSearchParams((params) => {
      params.delete('add')
      params.delete('shared')
      return params
    }, { replace: true })
  }, [inApp, requestedAdd, sharedText, dispatch, setSearchParams])

  // N opens Add from anywhere, unless something is being typed or is open
  useEffect(() => {
    if (!inApp) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'n' || e.ctrlKey || e.metaKey || e.altKey) return
      if ((e.target as HTMLElement).closest('input, textarea, select, [contenteditable]')) return
      if (document.querySelector('[role=dialog], [role=alertdialog], [role=menu]')) return
      e.preventDefault()
      dispatch(openAdd(addTypeFor(pathname)))
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [inApp, pathname, dispatch])

  return (
    // The shell is uncapped so backgrounds and footer reach the viewport edge
    // at any resolution; each page caps its own content width
    <div className={`App box-border flex min-w-[320px] justify-center ${isAppRoute ? 'bg-canvas' : ''} ${inApp ? 'xl:pl-60' : ''}`}>
      <Toaster
        duration={4000}
        theme={resolvedTheme}
        position="bottom-center"
        offset={24}
        mobileOffset={{ bottom: 'calc(5.25rem + env(safe-area-inset-bottom))', left: 16, right: 16 }}
        toastOptions={{
          classNames: {
            toast: 'rounded-2xl! border-transparent! bg-foreground! text-background! shadow-lg! font-sans!',
            title: 'text-sm! font-semibold!',
            description: 'text-background/70! text-xs!',
            actionButton: 'h-8! rounded-lg! bg-background/15! px-3! text-sm! font-bold! text-background!',
          },
        }}
      />
      {!isFocusedFlow && <Navbar hasSidebar={inApp} />}
      {/* Bottom padding keeps content clear of the fixed tab bar */}
      <main className={inApp ? 'pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0' : undefined}>
        {inApp && <SyncBar userId={user.id} />}
        {/* Keyed by path, so moving to another section clears the error */}
        <ErrorBoundary key={pathname}>
        <Suspense fallback={<div className="min-h-screen" />}>
          <Routes>
            <Route path="/" element={<HomeRedirect />} />
            <Route path="/home" element={<Home />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route element={<ProtectedRoutes />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/expense-tracker" element={<ExpenseTracker />} />
              <Route path="/expense-tracker-preview" element={<ExpenseTrackerPreview />} />
              <Route path="/goals-tracker" element={<GoalsTracker />} />
              <Route path="/iou-tracker" element={<IouTracker />} />
              <Route path="/profile" element={<Profile />} />
            </Route>
          </Routes>
        </Suspense>
        </ErrorBoundary>
      </main>
      {!isAppRoute && !isFocusedFlow && <Footer />}
      {inApp && (
        <>
          <Sidebar />
          <BottomNav />
          <Suspense fallback={null}>
            <AddSheet />
          </Suspense>
        </>
      )}
    </div>
  )
}

const App: React.FC = () => (
  <BrowserRouter>
    <AppContent />
  </BrowserRouter>
)

export default App
