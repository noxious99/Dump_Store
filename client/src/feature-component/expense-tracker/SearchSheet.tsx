import React from 'react'
import { X } from 'lucide-react'
import AppSheet from '@/components/app/AppSheet'
import { chip } from '@/components/app/styles'
import { CategoryIcon } from '@/components/CategoryIcon'
import { useRecordSearch } from '@/hooks/useRecordSearch'
import type { CategoryOption, LedgerEntry } from '@/types/expenseTracker'
import SearchField from './SearchField'
import SearchResults from './SearchResults'

interface SearchSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  categories: CategoryOption[]
  onOpen: (entry: LedgerEntry) => void
}

const SearchBody: React.FC<Pick<SearchSheetProps, 'categories' | 'onOpen'>> = ({ categories, onOpen }) => {
  const search = useRecordSearch()
  const category = categories.find((c) => c._id === search.categoryId)

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 px-5 pb-4">
        <SearchField autoFocus value={search.query} onChange={search.setQuery} />
        {category && (
          <button type="button" aria-label={`Remove ${category.name} filter`} onClick={() => search.setCategoryId('')} className={`${chip(true)} mt-3 capitalize`}>
            <CategoryIcon name={category.name} size={16} />
            {category.name}
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-border pb-4">
        {search.isAsking ? (
          // Rows pad themselves by 16px; the sheet's edge is 20px
          <div className="px-1">
            <SearchResults search={search} onOpen={onOpen} />
          </div>
        ) : (
          <div className="px-5 pt-5">
            <h3 className="text-sm font-bold">Or see a whole category</h3>
            <p className="mt-0.5 text-sm text-muted-foreground">Looks through every month, not only this one.</p>
            {/* All of them at once: a row that scrolls sideways hides the rest */}
            <div role="group" aria-label="Category" className="mt-4 grid grid-cols-3 gap-2">
              {categories.map((c) => (
                <button
                  key={c._id}
                  type="button"
                  onClick={() => search.setCategoryId(c._id)}
                  className="flex h-20 min-w-0 flex-col items-center justify-center gap-2 rounded-xl bg-grey-x100 px-1.5 transition-colors hover:bg-grey-x200 active:scale-[0.97]"
                >
                  <CategoryIcon name={c.name} fallback="miscellaneous" size={20} />
                  <span className="w-full truncate text-center text-xs font-semibold capitalize">{c.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

/** Search on phones and tablets. Wide screens have it on the page itself. */
const SearchSheet: React.FC<SearchSheetProps> = ({ open, onOpenChange, ...props }) => (
  <AppSheet open={open} onOpenChange={onOpenChange} title="Search" tall bare className="md:h-[70dvh]">
    <SearchBody {...props} />
  </AppSheet>
)

export default SearchSheet
