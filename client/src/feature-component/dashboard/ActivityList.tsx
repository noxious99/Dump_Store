import React from 'react'
import moment from 'moment'
import { Panel, SectionTitle } from '@/components/app/bits'
import { CategoryIcon } from '@/components/CategoryIcon'
import { useCurrency } from '@/hooks/useCurrency'
import type { ActivityItem } from '@/utils/activityFeed'
import { fmtAmount } from '@/utils/money'

const iconFor = (item: ActivityItem) =>
  item.kind === 'expense' || item.kind === 'income' ? item.title : item.kind === 'goal-completed' ? 'goal' : 'iou'

/** The latest from every tracker, newest first. */
const ActivityList: React.FC<{ items: ActivityItem[]; isLoading: boolean }> = ({ items, isLoading }) => {
  const { symbol } = useCurrency()
  return (
    <section>
      <SectionTitle>Recent activity</SectionTitle>
      <Panel className="divide-y divide-border">
        {isLoading ? (
          [1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center gap-3 px-4 py-3">
              <div className="skeleton h-10 w-10 rounded-xl" />
              <div className="skeleton h-4 flex-1 rounded" />
            </div>
          ))
        ) : items.length === 0 ? (
          <p className="px-4 py-5 text-sm text-muted-foreground">What you add shows up here.</p>
        ) : (
          items.map((item) => (
            <div key={item.id} className="flex items-center gap-3 px-4 py-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-grey-x100">
                <CategoryIcon name={iconFor(item)} size={20} fallback={item.kind === 'income' ? 'salary' : 'miscellaneous'} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold first-letter:capitalize">
                  {(item.kind === 'expense' || item.kind === 'income') && item.subtitle ? item.subtitle : item.title}
                </span>
                <span className="block truncate text-xs text-muted-foreground first-letter:capitalize">
                  {item.kind === 'expense' || item.kind === 'income' ? moment(item.date).fromNow() : `${item.subtitle}, ${moment(item.date).fromNow()}`}
                </span>
              </span>
              {item.amount != null && (
                <span className={`shrink-0 text-sm font-bold ${item.tone === 'positive' ? 'text-success' : ''}`}>
                  {item.tone === 'positive' && '+'}{symbol}{fmtAmount(item.amount)}
                </span>
              )}
            </div>
          ))
        )}
      </Panel>
    </section>
  )
}

export default ActivityList
