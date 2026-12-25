import React, { useEffect, useState } from 'react'
import moment from 'moment'
import { Bar as ChartBar, BarChart, CartesianGrid, ReferenceLine, XAxis, YAxis } from 'recharts'
import {
  Calendar, ChevronRight, Gauge, PieChart as PieIcon, PiggyBank, Repeat, Sparkles, Target, TrendingDown, TrendingUp, TriangleAlert,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import AppSheet from '@/components/app/AppSheet'
import LoadError from '@/components/app/LoadError'
import Segmented from '@/components/app/Segmented'
import { Bar } from '@/components/app/bits'
import { CategoryIcon } from '@/components/CategoryIcon'
import { ChartContainer, ChartTooltip } from '@/components/ui/chart'
import { useCurrency } from '@/hooks/useCurrency'
import axiosInstance from '@/utils/axiosInstance'
import { fmtRound, fmtShort } from '@/utils/money'
import type { AnalyticsData, AnalyticsInsight, AnalyticsRange, AnalyticsSeriesPoint } from '@/types/expenseTracker'
import ExportButtons from './ExportButtons'

interface AnalyticsSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Lets a note about the budget open the budget. */
  onOpenBudget?: () => void
}

const INSIGHT_ICONS: Record<string, LucideIcon> = {
  gauge: Gauge,
  target: Target,
  repeat: Repeat,
  piggy: PiggyBank,
  alert: TriangleAlert,
  'trend-up': TrendingUp,
  'trend-down': TrendingDown,
  pie: PieIcon,
  calendar: Calendar,
}

const RANGES: { value: AnalyticsRange; label: string }[] = [
  { value: 'this-month', label: 'This month' },
  { value: 'last-month', label: 'Last month' },
  { value: '3-months', label: '3 months' },
  { value: '6-months', label: '6 months' },
]

// The export covers exactly the dates on screen
const rangeDates = (range: AnalyticsRange) => {
  const now = moment()
  const monthsBack = { 'this-month': 0, 'last-month': 1, '3-months': 2, '6-months': 5 }[range]
  const last = range === 'last-month' ? now.clone().subtract(1, 'month') : now
  return {
    from: now.clone().subtract(monthsBack, 'month').startOf('month').toISOString(),
    to: last.clone().endOf('month').toISOString(),
    label: RANGES.find((r) => r.value === range)!.label,
  }
}

// Colors are set per mark, so the shadcn container gets no config
const NO_CONFIG = {}
const SPEND = 'var(--chart-1)'
const INCOME = 'var(--chart-2)'

interface TooltipProps {
  active?: boolean
  payload?: { dataKey?: string | number; name?: string; value?: number | string; payload?: AnalyticsSeriesPoint }[]
  symbol: string
}

const MoneyTooltip: React.FC<TooltipProps> = ({ active, payload, symbol }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-border bg-card px-3 py-2 text-xs shadow-lg">
      <p className="font-semibold">{payload[0].payload?.fullLabel}</p>
      {payload.map((p) => (
        <p key={String(p.dataKey)} className="mt-0.5 flex justify-between gap-4 text-muted-foreground">
          {p.name}
          <span className="font-bold text-foreground">{symbol}{fmtRound(Number(p.value))}</span>
        </p>
      ))}
    </div>
  )
}

const Heading: React.FC<{ children: React.ReactNode; aside?: React.ReactNode }> = ({ children, aside }) => (
  <div className="mb-3 flex items-center justify-between gap-3">
    <h3 className="text-sm font-bold">{children}</h3>
    {aside && <span className="flex items-center gap-3 text-xs text-muted-foreground">{aside}</span>}
  </div>
)

const Key: React.FC<{ color: string; label: string }> = ({ color, label }) => (
  <span className="flex items-center gap-1.5">
    <span className="h-2.5 w-2.5 rounded-sm" style={{ background: color }} />{label}
  </span>
)

const Notes: React.FC<{ insights: AnalyticsInsight[]; onOpenBudget?: () => void }> = ({ insights, onOpenBudget }) => {
  const { symbol } = useCurrency()
  return (
    <div className="divide-y divide-border overflow-hidden rounded-xl border border-border">
      {insights.map((insight) => {
        const Icon = INSIGHT_ICONS[insight.icon] ?? Sparkles
        const tone = insight.tone === 'good' ? 'text-success' : insight.tone === 'warn' ? 'text-warning' : 'text-muted-foreground'
        const content = (
          <>
            <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${tone}`} />
            <span className="flex-1 text-sm leading-relaxed">{insight.text.split('¤').join(symbol)}</span>
          </>
        )
        return insight.action === 'budget' && onOpenBudget ? (
          <button key={insight.id} type="button" onClick={onOpenBudget} className="flex w-full items-start gap-3 px-3.5 py-3 text-left hover:bg-grey-x100">
            {content}
            <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
          </button>
        ) : (
          <div key={insight.id} className="flex items-start gap-3 px-3.5 py-3">{content}</div>
        )
      })}
    </div>
  )
}

const Trends: React.FC<{ data: AnalyticsData; onOpenBudget?: () => void }> = ({ data, onOpenBudget }) => {
  const { symbol } = useCurrency()
  const isMonthly = data.range.granularity === 'month'
  const { spend, income, balance } = data.totals
  const dailyBudget = data.range.key === 'this-month' && data.budget > 0 && data.series.length ? data.budget / data.series.length : 0
  const biggest = data.categories[0]?.total ?? 0

  const totals = [
    { label: 'Spent', value: `${symbol}${fmtShort(spend)}` },
    { label: 'Income', value: `${symbol}${fmtShort(income)}` },
    { label: balance < 0 ? 'Short by' : 'Left over', value: `${symbol}${fmtShort(Math.abs(balance))}`, tone: balance < 0 ? 'text-error' : 'text-success' },
  ]

  return (
    <div className="space-y-7">
      <dl className="grid grid-cols-3 gap-2">
        {totals.map((t) => (
          <div key={t.label} className="rounded-xl bg-grey-x100 px-3 py-3">
            <dt className="text-xs text-muted-foreground">{t.label}</dt>
            <dd className={`mt-0.5 text-lg font-extrabold tracking-tight ${t.tone ?? ''}`}>{t.value}</dd>
          </div>
        ))}
      </dl>

      <section>
        <Heading
          aside={
            isMonthly ? (
              <><Key color={SPEND} label="Spent" /><Key color={INCOME} label="Income" /></>
            ) : dailyBudget > 0 ? (
              <><span className="w-4 border-t-2 border-dashed border-muted-foreground" />Budget, {symbol}{fmtRound(dailyBudget)} a day</>
            ) : undefined
          }
        >
          {isMonthly ? 'Spending and income by month' : 'Spending by day'}
        </Heading>
        <ChartContainer config={NO_CONFIG} className="aspect-auto h-48 w-full">
          <BarChart data={data.series} margin={{ top: 8, right: 4, left: 0, bottom: 0 }} barGap={2}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              fontSize={11}
              interval={isMonthly ? 0 : Math.max(Math.floor(data.series.length / 6), 0)}
            />
            <YAxis tickLine={false} axisLine={false} width={44} fontSize={11} tickCount={4} tickFormatter={(v) => `${symbol}${fmtShort(Number(v))}`} />
            <ChartTooltip cursor={{ fill: 'var(--grey-x100)' }} content={<MoneyTooltip symbol={symbol} />} />
            {dailyBudget > 0 && <ReferenceLine y={dailyBudget} stroke="var(--muted-foreground)" strokeWidth={1.5} strokeDasharray="4 4" />}
            <ChartBar dataKey="spend" name="Spent" fill={SPEND} radius={[4, 4, 0, 0]} {...(isMonthly ? { barSize: 24 } : { maxBarSize: 16 })} />
            {isMonthly && <ChartBar dataKey="income" name="Income" fill={INCOME} radius={[4, 4, 0, 0]} barSize={24} />}
          </BarChart>
        </ChartContainer>
      </section>

      {data.categories.length > 0 && (
        <section>
          <Heading>Where it went</Heading>
          <ul className="space-y-3.5">
            {data.categories.map((category) => (
              <li key={category.categoryId ?? category.name} className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-grey-x100">
                  <CategoryIcon name={category.name} size={20} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="truncate font-semibold capitalize">{category.name}</span>
                    <span className="shrink-0">
                      <span className="font-bold">{symbol}{fmtRound(category.total)}</span>
                      <span className="ml-2 inline-block w-9 text-right text-xs text-muted-foreground">{category.pct}%</span>
                    </span>
                  </p>
                  <Bar pct={(category.total / biggest) * 100} color={SPEND} className="mt-1.5" />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.insights.length > 0 && (
        <section>
          <Heading>What stands out</Heading>
          <Notes insights={data.insights} onOpenBudget={onOpenBudget} />
        </section>
      )}
    </div>
  )
}

const TrendsBody: React.FC<{ onOpenBudget?: () => void }> = ({ onOpenBudget }) => {
  const [range, setRange] = useState<AnalyticsRange>('this-month')
  // Kept while the sheet is open; reopening loads fresh numbers
  const [cache, setCache] = useState<Partial<Record<AnalyticsRange, AnalyticsData>>>({})
  const [hasFailed, setHasFailed] = useState(false)
  const data = cache[range]

  useEffect(() => {
    if (data || hasFailed) return
    let isStale = false
    axiosInstance
      .get<AnalyticsData>('/v1/expenses/analytics', { params: { range } })
      .then((res) => !isStale && setCache((c) => ({ ...c, [range]: res.data })))
      .catch(() => !isStale && setHasFailed(true))
    return () => {
      isStale = true
    }
  }, [range, data, hasFailed])

  const isEmpty = data && data.totals.spend === 0 && data.totals.income === 0

  return (
    <div className="space-y-5">
      <Segmented
        label="Period"
        options={RANGES}
        value={range}
        onChange={(value) => {
          setRange(value)
          setHasFailed(false)
        }}
      />
      {hasFailed && !data ? (
        <LoadError onRetry={() => setHasFailed(false)} />
      ) : !data ? (
        <div aria-busy className="space-y-5">
          <div className="skeleton h-16 rounded-xl" />
          <div className="skeleton h-48 rounded-xl" />
          <div className="skeleton h-40 rounded-xl" />
        </div>
      ) : isEmpty ? (
        <p className="py-16 text-center text-sm text-muted-foreground">Nothing recorded in this period.</p>
      ) : (
        <>
          <Trends data={data} onOpenBudget={onOpenBudget} />
          <section>
            <Heading>Export this period</Heading>
            <ExportButtons {...rangeDates(range)} />
          </section>
        </>
      )}
      {/* Fades the edge while there's more below, so the cut-off is obvious */}
      <div aria-hidden className="pointer-events-none sticky bottom-0 -mt-4 h-10 bg-gradient-to-t from-card to-transparent" />
    </div>
  )
}

const AnalyticsSheet: React.FC<AnalyticsSheetProps> = ({ open, onOpenChange, onOpenBudget }) => (
  <AppSheet open={open} onOpenChange={onOpenChange} title="Trends" tall className="md:max-w-2xl">
    <TrendsBody onOpenBudget={onOpenBudget} />
  </AppSheet>
)

export default AnalyticsSheet
