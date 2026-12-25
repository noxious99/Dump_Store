import React, { useMemo, useState } from 'react'
import { useDispatch } from 'react-redux'
import { useSearchParams } from 'react-router-dom'
import { ChevronRight, Handshake, Plus, Search } from 'lucide-react'
import HeroPanel, { HeroStats } from '@/components/app/HeroPanel'
import LoadError from '@/components/app/LoadError'
import PersonAvatar from '@/components/app/PersonAvatar'
import Segmented from '@/components/app/Segmented'
import { EmptyState, PageHeader, Panel } from '@/components/app/bits'
import { fieldClass, pageShell, primaryButton } from '@/components/app/styles'
import BalanceBars from '@/feature-component/iou-tracker/BalanceBars'
import IouDetailSheet from '@/feature-component/iou-tracker/IouDetailSheet'
import IouFormSheet from '@/feature-component/iou-tracker/IouFormSheet'
import IouListSkeleton from '@/feature-component/iou-tracker/IouListSkeleton'
import IouRow from '@/feature-component/iou-tracker/IouRow'
import PersonSheet, { PersonBody } from '@/feature-component/iou-tracker/PersonSheet'
import { useCurrency } from '@/hooks/useCurrency'
import { useIous } from '@/hooks/useIous'
import { useIsMobile } from '@/hooks/useIsMobile'
import { openAdd } from '@/store/uiSlice'
import type { AppDispatch } from '@/store/store'
import { relativeDay } from '@/utils/dates'
import { balancesByPerson, byUrgency, isOpenIou, totalsOf, type PersonBalance } from '@/utils/ious'
import { fmtAmount, fmtRound } from '@/utils/money'

type View = 'people' | 'open' | 'past'

const VIEWS: { value: View; label: string }[] = [
  { value: 'people', label: 'People' },
  { value: 'open', label: 'Open' },
  { value: 'past', label: 'Past' },
]

// Short lists are faster to read than to search
const SEARCH_FROM = 7

const personLine = (person: PersonBalance): string => {
  if (person.open.length === 0) return 'All settled'
  if (person.overdue) return `${person.overdue} overdue`
  if (person.nextDue) return `Next due ${relativeDay(person.nextDue)}`
  return `${person.open.length} open`
}

const IouTracker: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>()
  const { symbol } = useCurrency()
  const actions = useIous()
  const isMobile = useIsMobile()
  const { ious, isLoading, hasFailed, refetch } = actions
  // Home links straight to one IOU with ?open=
  const [searchParams, setSearchParams] = useSearchParams()

  const [view, setView] = useState<View>('people')
  const [query, setQuery] = useState('')
  const [openId, setOpenId] = useState(() => searchParams.get('open'))
  const [editId, setEditId] = useState<string | null>(null)
  const [personKey, setPersonKey] = useState<string | null>(null)

  const people = useMemo(() => balancesByPerson(ious), [ious])
  const totals = totalsOf(ious)
  const editing = ious.find((i) => i._id === editId) ?? null

  const text = query.trim().toLowerCase()
  const matches = (name: string, note?: string | null) => !text || name.toLowerCase().includes(text) || Boolean(note?.toLowerCase().includes(text))
  const visiblePeople = people.filter((p) => matches(p.name))
  const visibleIous =
    view === 'open'
      ? ious.filter((i) => isOpenIou(i) && matches(i.counterpartyName, i.note)).sort(byUrgency)
      : ious
          .filter((i) => !isOpenIou(i) && matches(i.counterpartyName, i.note))
          .sort((a, b) => (b.actualPaybackDate || b.updatedAt).localeCompare(a.actualPaybackDate || a.updatedAt))
  const count = view === 'people' ? visiblePeople.length : visibleIous.length

  // With room for both, the list keeps its place and the person opens beside it
  const beside = !isMobile && view === 'people' ? visiblePeople.find((p) => p.key === personKey) ?? visiblePeople[0] : undefined

  const closeIou = () => {
    setOpenId(null)
    if (searchParams.has('open')) setSearchParams({}, { replace: true })
  }

  return (
    <div className={pageShell}>
      <PageHeader title="IOUs" />

      {isLoading ? (
        <IouListSkeleton />
      ) : hasFailed && ious.length === 0 ? (
        <LoadError onRetry={() => void refetch()} />
      ) : ious.length === 0 ? (
        <EmptyState
          icon={<Handshake className="h-6 w-6 text-secondary" />}
          title="Nothing lent or borrowed"
          body="Add money you've lent or borrowed. Tracero keeps one balance per person and tells you when it's due."
          action={
            <button type="button" onClick={() => dispatch(openAdd('iou'))} className={primaryButton}>
              <Plus className="h-4 w-4" />Add an IOU
            </button>
          }
        />
      ) : (
        <div className="space-y-6 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-6 lg:gap-y-7 lg:space-y-0">
          <HeroPanel
            tone="iou"
            className="lg:col-span-2 lg:min-h-64"
            aside={people.some((p) => p.net !== 0) && <BalanceBars people={people} />}
            label={totals.net === 0 ? "You're even" : totals.net > 0 ? "You're owed overall" : 'You owe overall'}
            value={`${symbol}${fmtRound(Math.abs(totals.net))}`}
          >
            <HeroStats
              items={[
                { label: 'Owed to you', value: `${symbol}${fmtRound(totals.owedToYou)}` },
                { label: 'You owe', value: `${symbol}${fmtRound(totals.youOwe)}` },
                { label: 'Overdue', value: totals.overdue || 'None' },
              ]}
            />
          </HeroPanel>

          <section className={`space-y-3 ${beside ? '' : 'lg:col-span-2'}`}>
            <Segmented label="Show" options={VIEWS} value={view} onChange={setView} className="bg-grey-x200/70" />
            {ious.length >= SEARCH_FROM && (
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name or note" aria-label="Search IOUs" className={`${fieldClass} pl-11`} />
              </div>
            )}
            <Panel className="divide-y divide-border overflow-hidden">
              {count === 0 && (
                <p className="px-4 py-7 text-center text-sm text-muted-foreground">
                  {text ? 'Nothing matches. Try a shorter word.' : view === 'open' ? 'Everything is settled.' : 'Settled IOUs show up here.'}
                </p>
              )}
              {view === 'people'
                ? visiblePeople.map((person) => (
                    <button key={person.key} type="button" onClick={() => setPersonKey(person.key)} aria-current={beside?.key === person.key || undefined} className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-grey-x100 ${beside?.key === person.key ? 'bg-grey-x100' : ''}`}>
                      <PersonAvatar name={person.name} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{person.name}</span>
                        <span className={`block text-xs ${person.overdue ? 'font-semibold text-warning' : 'text-muted-foreground'}`}>{personLine(person)}</span>
                      </span>
                      {person.net !== 0 && (
                        <span className="shrink-0 text-right">
                          <span className={`block text-sm font-bold ${person.net > 0 ? 'text-success' : 'text-error'}`}>{symbol}{fmtAmount(Math.abs(person.net))}</span>
                          <span className="block text-xs text-muted-foreground">{person.net > 0 ? 'owes you' : 'you owe'}</span>
                        </span>
                      )}
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </button>
                  ))
                : visibleIous.map((iou) => <IouRow key={iou._id} iou={iou} onOpen={() => setOpenId(iou._id)} />)}
            </Panel>
          </section>

          {beside && (
            <Panel className="flex flex-col pb-5 pt-5 lg:sticky lg:top-20 xl:top-8">
              <h2 className="flex items-center gap-3 px-5 pb-3 text-lg font-bold">
                <PersonAvatar name={beside.name} />
                <span className="truncate">{beside.name}</span>
              </h2>
              <PersonBody key={beside.key} person={beside} actions={actions} onClose={() => {}} onOpenIou={(iou) => setOpenId(iou._id)} />
            </Panel>
          )}
        </div>
      )}

      <PersonSheet
        person={isMobile ? people.find((p) => p.key === personKey) ?? null : null}
        actions={actions}
        onClose={() => setPersonKey(null)}
        onOpenIou={(iou) => {
          setPersonKey(null)
          setOpenId(iou._id)
        }}
      />
      <IouDetailSheet
        iou={ious.find((i) => i._id === openId) ?? null}
        actions={actions}
        onClose={closeIou}
        onEdit={() => {
          setEditId(openId)
          closeIou()
        }}
      />
      <IouFormSheet
        open={Boolean(editing)}
        onOpenChange={(open) => !open && setEditId(null)}
        iou={editing}
        people={people.map((p) => p.name)}
        onSubmit={async (payload) => {
          if (!editing) return
          await actions.updateIou(editing, payload)
          setEditId(null)
        }}
      />
    </div>
  )
}

export default IouTracker
