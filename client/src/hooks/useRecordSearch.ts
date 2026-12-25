import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { selectDataVersion } from '@/store/uiSlice'
import axiosInstance from '@/utils/axiosInstance'
import type { SearchResult } from '@/types/expenseTracker'

/** Searches every month's records by text, category or both. */
export const useRecordSearch = () => {
  const dataVersion = useSelector(selectDataVersion)
  const [query, setQuery] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [result, setResult] = useState<SearchResult | null>(null)
  const [hasFailed, setHasFailed] = useState(false)
  const text = query.trim()
  const isAsking = Boolean(text || categoryId)

  useEffect(() => {
    if (!isAsking) {
      setResult(null)
      setHasFailed(false)
      return
    }
    let isStale = false
    // Wait for a pause in typing before asking the server
    const timer = window.setTimeout(() => {
      axiosInstance
        .get<SearchResult>('/v1/expenses/search', { params: { q: text || undefined, categoryId: categoryId || undefined } })
        .then(({ data }) => {
          if (isStale) return
          setResult(data)
          setHasFailed(false)
        })
        .catch(() => !isStale && setHasFailed(true))
    }, 250)
    return () => {
      isStale = true
      window.clearTimeout(timer)
    }
  }, [text, categoryId, isAsking, dataVersion])

  const clear = () => {
    setQuery('')
    setCategoryId('')
  }

  return { query, setQuery, categoryId, setCategoryId, result, hasFailed, isAsking, clear }
}

export type RecordSearch = ReturnType<typeof useRecordSearch>
