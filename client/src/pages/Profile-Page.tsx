import React, { useState } from 'react'
import { useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { ChevronRight, Coins, KeyRound, LogOut, Mail, Monitor, Moon, Repeat, Shapes, Sun, Trash2, UserRound } from 'lucide-react'
import { toast } from 'sonner'
import LoadError from '@/components/app/LoadError'
import Segmented from '@/components/app/Segmented'
import { PageHeader, Panel, SectionTitle } from '@/components/app/bits'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { logout } from '@/feature-component/auth/userSlice'
import ExportButtons from '@/feature-component/expense-tracker/ExportButtons'
import RecurringManager from '@/feature-component/expense-tracker/RecurringManager'
import CategoriesSheet from '@/feature-component/profile/CategoriesSheet'
import DeleteAccountSheet from '@/feature-component/profile/DeleteAccountSheet'
import NameSheet from '@/feature-component/profile/NameSheet'
import PasswordSheet from '@/feature-component/profile/PasswordSheet'
import ProfileHeader from '@/feature-component/profile/ProfileHeader'
import { useCurrency } from '@/hooks/useCurrency'
import { useProfile } from '@/hooks/useProfile'
import { useRecurring } from '@/hooks/useRecurring'
import { useTheme } from '@/hooks/useTheme'
import type { AppDispatch } from '@/store/store'
import { SUPPORTED_CURRENCIES } from '@/utils/currency'

type OpenSheet = 'name' | 'password' | 'categories' | 'recurring' | 'delete' | null

const THEMES = [
  { value: 'light' as const, label: 'Light', icon: <Sun className="h-4 w-4" /> },
  { value: 'dark' as const, label: 'Dark', icon: <Moon className="h-4 w-4" /> },
  { value: 'system' as const, label: 'Auto', icon: <Monitor className="h-4 w-4" /> },
]

interface RowProps {
  icon: React.ReactNode
  label: string
  value?: string
  /** Without it the row is just information. */
  onClick?: () => void
}

const Row: React.FC<RowProps> = ({ icon, label, value, onClick }) => {
  const content = (
    <>
      <span className="text-muted-foreground [&_svg]:h-5 [&_svg]:w-5">{icon}</span>
      <span className="text-sm font-semibold">{label}</span>
      <span className="ml-auto min-w-0 truncate text-sm text-muted-foreground">{value}</span>
      {onClick && <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />}
    </>
  )
  const className = 'flex min-h-14 w-full items-center gap-3 px-4 text-left'
  return onClick ? (
    <button type="button" onClick={onClick} className={`${className} transition-colors hover:bg-grey-x100`}>{content}</button>
  ) : (
    <div className={className}>{content}</div>
  )
}

const Profile: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>()
  const navigate = useNavigate()
  const { theme, setTheme } = useTheme()
  const { currency } = useCurrency()
  const { profile, counts, hasFailed, isUploading, refetch, saveName, uploadAvatar, saveCurrency } = useProfile()
  const recurring = useRecurring()
  const [sheet, setSheet] = useState<OpenSheet>(null)
  const [now] = useState(() => new Date().toISOString())

  const setOpen = (name: Exclude<OpenSheet, null>) => (open: boolean) => setSheet(open ? name : null)
  const leave = () => {
    dispatch(logout())
    navigate('/')
  }
  const activeRules = recurring.rules.filter((r) => r.isActive).length

  return (
    <div className="mx-auto max-w-6xl space-y-4 px-4 pb-10 pt-1 lg:space-y-6 lg:px-8 lg:pt-4">
      <PageHeader title="Profile" />

      {hasFailed && !profile ? (
        <LoadError onRetry={() => void refetch()} />
      ) : !profile ? (
        <div aria-busy aria-label="Loading profile" className="space-y-6">
          <div className="skeleton h-44 rounded-2xl" />
          <div className="skeleton h-56 rounded-2xl" />
        </div>
      ) : (
        <div className="space-y-6 lg:grid lg:grid-cols-2 lg:items-start lg:gap-8 lg:space-y-0">
          <div className="space-y-6">
            <ProfileHeader profile={profile} counts={counts} isUploading={isUploading} onPickPhoto={(file) => void uploadAvatar(file)} />
            <section>
              <SectionTitle>Account</SectionTitle>
              <Panel className="divide-y divide-border overflow-hidden">
                <Row icon={<UserRound />} label="Name" value={profile.name || 'Add your name'} onClick={() => setSheet('name')} />
                <Row icon={<Mail />} label="Email" value={profile.email} />
                <Row icon={<KeyRound />} label="Change password" onClick={() => setSheet('password')} />
              </Panel>
            </section>
          </div>

          <div className="space-y-6">
            <section>
              <SectionTitle>Preferences</SectionTitle>
              <Panel className="divide-y divide-border overflow-hidden">
                <div className="p-4">
                  <p className="mb-2.5 text-sm font-semibold">Theme</p>
                  <Segmented label="Theme" options={THEMES} value={theme} onChange={setTheme} />
                </div>
                <div className="flex min-h-14 items-center gap-3 px-4 py-2">
                  <Coins className="h-5 w-5 text-muted-foreground" />
                  <span className="flex-1">
                    <span className="block text-sm font-semibold">Currency</span>
                    <span className="block text-xs text-muted-foreground">Changes the symbol. Amounts aren't converted.</span>
                  </span>
                  <Select value={currency} onValueChange={(value) => void saveCurrency(value, currency)}>
                    <SelectTrigger aria-label="Currency" className="h-10 w-auto gap-2 rounded-xl border-border bg-card font-semibold">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SUPPORTED_CURRENCIES.map((c) => <SelectItem key={c.code} value={c.code}>{c.code} ({c.symbol})</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <Row icon={<Shapes />} label="Categories" onClick={() => setSheet('categories')} />
                <Row icon={<Repeat />} label="Repeating entries" value={activeRules ? `${activeRules} active` : 'None yet'} onClick={() => setSheet('recurring')} />
              </Panel>
            </section>

            <section>
              <SectionTitle>Your data</SectionTitle>
              <Panel className="p-4">
                <p className="mb-3 text-sm text-muted-foreground">Every expense and income you've recorded. CSV opens in Excel and Google Sheets.</p>
                <ExportButtons from="2000-01-01T00:00:00.000Z" to={now} label="All records" />
              </Panel>
            </section>

            <Panel className="divide-y divide-border overflow-hidden">
              <Row icon={<LogOut />} label="Sign out" onClick={leave} />
              <button type="button" onClick={() => setSheet('delete')} className="flex min-h-14 w-full items-center gap-3 px-4 text-left text-sm font-semibold text-error transition-colors hover:bg-grey-x100">
                <Trash2 className="h-5 w-5" />Delete account
              </button>
            </Panel>
          </div>

          <NameSheet open={sheet === 'name'} onOpenChange={setOpen('name')} name={profile.name} onSave={saveName} />
        </div>
      )}

      <PasswordSheet open={sheet === 'password'} onOpenChange={setOpen('password')} />
      <CategoriesSheet open={sheet === 'categories'} onOpenChange={setOpen('categories')} />
      <RecurringManager open={sheet === 'recurring'} onOpenChange={setOpen('recurring')} actions={recurring} />
      <DeleteAccountSheet
        open={sheet === 'delete'}
        onOpenChange={setOpen('delete')}
        onDeleted={() => {
          leave()
          toast.success('Your account is deleted')
        }}
      />
    </div>
  )
}

export default Profile
