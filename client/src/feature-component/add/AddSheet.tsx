import React, { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { toast } from 'sonner'
import AppSheet from '@/components/app/AppSheet'
import Segmented from '@/components/app/Segmented'
import GoalForm from '@/feature-component/goal-tracker/GoalForm'
import IouForm from '@/feature-component/iou-tracker/IouForm'
import axiosInstance from '@/utils/axiosInstance'
import { closeAdd, dataChanged, selectAdd, type AddRequest, type AddType } from '@/store/uiSlice'
import type { AppDispatch } from '@/store/store'
import type { GoalPayload } from '@/types/goal'
import type { IouPayload } from '@/types/iou'
import QuickText from './QuickText'
import TransactionForm from './TransactionForm'
import { useAddData } from './useAddData'

const TABS: { value: AddType; label: string }[] = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
  { value: 'goal', label: 'Goal' },
  { value: 'iou', label: 'IOU' },
]

const AddBody: React.FC<{ request: AddRequest; onDone: () => void }> = ({ request, onDone }) => {
  const dispatch = useDispatch<AppDispatch>()
  const navigate = useNavigate()
  const data = useAddData(true)
  const [type, setType] = useState<AddType>(request.type)
  const [isWriting, setIsWriting] = useState(Boolean(request.text))

  const createGoal = async (payload: GoalPayload) => {
    await axiosInstance.post('/v1/goals', payload)
    dispatch(dataChanged())
    toast.success('Goal created', { action: { label: 'View', onClick: () => navigate('/goals-tracker') } })
    onDone()
  }

  const createIou = async (payload: IouPayload) => {
    const { data: created } = await axiosInstance.post('/v1/iou', payload)
    dispatch(dataChanged())
    const id = created?._id ?? created?.iou?._id
    toast.success(payload.type === 'lent' ? `${payload.counterpartyName} owes you` : `You owe ${payload.counterpartyName}`, {
      description: 'IOU added',
      action: id
        ? {
            label: 'Undo',
            onClick: () => {
              axiosInstance
                .delete(`/v1/iou/${id}`)
                .then(() => {
                  dispatch(dataChanged())
                  toast.success('Removed')
                })
                .catch(() => toast.error("Couldn't undo that"))
            },
          }
        : undefined,
    })
    onDone()
  }

  if (isWriting) {
    return (
      <>
        <div className="flex shrink-0 items-center gap-1 pb-3 pl-2 pr-16 pt-5 md:pt-4">
          <button type="button" aria-label="Back" onClick={() => setIsWriting(false)} className="flex h-10 w-10 items-center justify-center rounded-xl hover:bg-grey-x100">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <h2 className="text-lg font-bold">Type or paste</h2>
        </div>
        <QuickText initialText={request.text} data={data} onDone={onDone} />
      </>
    )
  }

  return (
    <>
      <div className="shrink-0 px-5 pb-3 pr-16 pt-6 md:pt-4">
        <Segmented label="What to add" options={TABS} value={type} onChange={setType} />
      </div>
      {type === 'goal' ? (
        <GoalForm onSubmit={createGoal} />
      ) : type === 'iou' ? (
        <IouForm people={data.people} onSubmit={createIou} />
      ) : (
        // Same form for both, so an amount typed on the wrong tab isn't lost
        <TransactionForm mode={type} data={data} initialAmount={request.amount} onWrite={() => setIsWriting(true)} onDone={onDone} />
      )}
    </>
  )
}

/** Add anything from anywhere. Mounted once in the app shell. */
const AddSheet: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>()
  const { addOpen, add } = useSelector(selectAdd)
  const close = () => dispatch(closeAdd())

  return (
    <AppSheet open={addOpen} onOpenChange={(open) => !open && close()} title="Add" hideTitle tall bare>
      <AddBody request={add} onDone={close} />
    </AppSheet>
  )
}

export default AddSheet
