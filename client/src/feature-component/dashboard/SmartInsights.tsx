import React, { useCallback, useEffect, useState } from 'react'
import { RefreshCw, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { Panel, SectionTitle } from '@/components/app/bits'
import { CategoryIcon } from '@/components/CategoryIcon'
import { useCurrency } from '@/hooks/useCurrency'
import axiosInstance from '@/utils/axiosInstance'
import type { DashboardInsight } from '@/types/dashboard'

const DOMAIN_ICON = { expense: 'expense', goals: 'goal', iou: 'iou' } as const

/**
 * Notes on the user's own numbers. They load on their own, so a slow AI
 * answer never holds up the rest of Home.
 */
const SmartInsights: React.FC = () => {
  const { symbol } = useCurrency()
  const [insights, setInsights] = useState<DashboardInsight[]>([])
  const [isAi, setIsAi] = useState(false)
  const [status, setStatus] = useState<'loading' | 'ready' | 'refreshing' | 'failed'>('loading')
  // New insights are capped per day by the server
  const [used, setUsed] = useState(0)
  const [limit, setLimit] = useState<number | null>(null)

  const load = useCallback(async (refresh: boolean) => {
    if (refresh) setStatus('refreshing')
    try {
      const { data } = await axiosInstance.get('/v1/insights/dashboard', { params: refresh ? { refresh: true } : {} })
      setInsights(data?.insights ?? [])
      setIsAi(data?.source === 'ai')
      if (typeof data?.refreshLimit === 'number') setLimit(data.refreshLimit)
      if (typeof data?.refreshesUsed === 'number') setUsed(data.refreshesUsed)
      if (data?.limitReached) toast.message(`That's today's ${data.refreshLimit ?? 3} refreshes used. More tomorrow`)
      setStatus('ready')
    } catch {
      if (refresh) toast.error("Couldn't refresh the insights")
      setStatus(refresh ? 'ready' : 'failed')
    }
  }, [])

  useEffect(() => {
    void load(false)
  }, [load])

  const isSpent = limit !== null && used >= limit

  return (
    <section id="smart-insights" className="scroll-mt-20">
      <SectionTitle
        action={
          <button
            type="button"
            onClick={() => void load(true)}
            disabled={status === 'loading' || status === 'refreshing' || isSpent}
            className="inline-flex h-9 items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${status === 'refreshing' ? 'animate-spin' : ''}`} />
            {limit === null ? 'Refresh' : isSpent ? 'More tomorrow' : `Refresh (${limit - used} left)`}
          </button>
        }
      >
        Insights
        {isAi && status !== 'loading' && <span className="ml-2 align-middle text-xs font-semibold text-muted-foreground">by AI</span>}
      </SectionTitle>
      <Panel className="divide-y divide-border">
        {status === 'loading' ? (
          [1, 2, 3].map((i) => (
            <div key={i} className="flex gap-3 px-4 py-4">
              <div className="skeleton h-5 w-5 rounded-md" />
              <div className="flex-1 space-y-2"><div className="skeleton h-3 rounded" /><div className="skeleton h-3 w-2/3 rounded" /></div>
            </div>
          ))
        ) : insights.length === 0 ? (
          <p className="px-4 py-5 text-sm text-muted-foreground">
            {status === 'failed' ? "Couldn't load insights right now." : 'Log a few expenses and Tracero will point out what stands out.'}
          </p>
        ) : (
          insights.map((insight) => (
            <div key={insight.id} className="flex gap-3 px-4 py-3.5">
              <span className="mt-0.5 shrink-0">
                {insight.domain === 'general' ? <Sparkles className="h-5 w-5 text-primary" /> : <CategoryIcon name={DOMAIN_ICON[insight.domain]} size={20} />}
              </span>
              <p className="text-sm leading-relaxed">{insight.text.split('¤').join(symbol)}</p>
            </div>
          ))
        )}
      </Panel>
    </section>
  )
}

export default SmartInsights
