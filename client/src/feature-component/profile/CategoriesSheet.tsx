import React, { useCallback, useEffect, useState } from 'react'
import { Loader2, Trash2 } from 'lucide-react'
import { useDispatch } from 'react-redux'
import { toast } from 'sonner'
import AppSheet from '@/components/app/AppSheet'
import ConfirmBox from '@/components/app/ConfirmBox'
import { FormError } from '@/components/app/bits'
import { fieldClass, primaryButton } from '@/components/app/styles'
import { CategoryIcon } from '@/components/CategoryIcon'
import { dataChanged } from '@/store/uiSlice'
import type { AppDispatch } from '@/store/store'
import type { CategoryOption } from '@/types/expenseTracker'
import { errorMessage } from '@/utils/apiError'
import axiosInstance from '@/utils/axiosInstance'

const Row: React.FC<{ category: CategoryOption; onDelete?: () => void }> = ({ category, onDelete }) => (
  <li className="flex items-center gap-3 py-2">
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-grey-x100">
      <CategoryIcon name={category.name} size={20} />
    </span>
    <span className="min-w-0 flex-1 truncate text-sm font-semibold capitalize">{category.name}</span>
    {onDelete && (
      <button type="button" onClick={onDelete} aria-label={`Delete ${category.name}`} className="flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground hover:bg-grey-x100 hover:text-error">
        <Trash2 className="h-4 w-4" />
      </button>
    )}
  </li>
)

const CategoriesBody: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>()
  const [categories, setCategories] = useState<CategoryOption[] | null>(null)
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [isBusy, setIsBusy] = useState(false)
  const [deleting, setDeleting] = useState<CategoryOption | null>(null)

  const load = useCallback(async () => {
    try {
      const { data } = await axiosInstance.get<CategoryOption[]>('/v1/expenses/category')
      setCategories(data ?? [])
    } catch (err) {
      setError(errorMessage(err, "Couldn't load your categories"))
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return setError('Enter a name first')
    setIsBusy(true)
    setError('')
    try {
      await axiosInstance.post('/v1/expenses/category', { name: name.trim() })
      setName('')
      dispatch(dataChanged())
      await load()
    } catch (err) {
      setError(errorMessage(err, "Couldn't add the category"))
    } finally {
      setIsBusy(false)
    }
  }

  const handleDelete = async (category: CategoryOption) => {
    try {
      await axiosInstance.delete(`/v1/expenses/category/${category._id}`)
      dispatch(dataChanged())
      toast.success('Category deleted')
      setDeleting(null)
      await load()
    } catch (err) {
      toast.error(errorMessage(err, "Couldn't delete the category"))
    }
  }

  if (deleting) {
    return (
      <ConfirmBox
        title={`Delete ${deleting.name}?`}
        body="Its expenses move to Miscellaneous. Nothing you logged is lost."
        confirmLabel="Delete category"
        onCancel={() => setDeleting(null)}
        onConfirm={() => handleDelete(deleting)}
      />
    )
  }

  const own = categories?.filter((c) => c.isDefault === false) ?? []
  const builtIn = categories?.filter((c) => c.isDefault !== false) ?? []

  return (
    <div className="space-y-5 pb-2">
      <form onSubmit={handleAdd} className="space-y-2">
        <div className="flex gap-2">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New category" aria-label="New category" maxLength={30} className={fieldClass} />
          <button type="submit" disabled={isBusy} className={primaryButton}>
            {isBusy && <Loader2 className="h-4 w-4 animate-spin" />}Add
          </button>
        </div>
        <FormError>{error}</FormError>
      </form>
      {!categories ? (
        !error && <div aria-busy className="skeleton h-60 rounded-xl" />
      ) : (
        <>
          {own.length > 0 && (
            <section>
              <h3 className="mb-1 text-sm font-bold">Yours</h3>
              <ul className="divide-y divide-border">{own.map((c) => <Row key={c._id} category={c} onDelete={() => setDeleting(c)} />)}</ul>
            </section>
          )}
          <section>
            <h3 className="mb-1 text-sm font-bold">Built in</h3>
            <ul className="divide-y divide-border">{builtIn.map((c) => <Row key={c._id} category={c} />)}</ul>
          </section>
        </>
      )}
    </div>
  )
}

const CategoriesSheet: React.FC<{ open: boolean; onOpenChange: (open: boolean) => void }> = ({ open, onOpenChange }) => (
  <AppSheet open={open} onOpenChange={onOpenChange} title="Categories">
    <CategoriesBody />
  </AppSheet>
)

export default CategoriesSheet
