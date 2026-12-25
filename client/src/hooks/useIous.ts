import { useCallback, useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { toast } from 'sonner'
import axiosInstance from '@/utils/axiosInstance'
import { errorMessage } from '@/utils/apiError'
import { celebrate } from '@/utils/celebrate'
import { useCurrency } from '@/hooks/useCurrency'
import { fmtAmount } from '@/utils/money'
import { dataChanged, selectDataVersion } from '@/store/uiSlice'
import type { AppDispatch } from '@/store/store'
import type { Iou, IouPayload } from '@/types/iou'

export interface Settlement {
  /** Leave out to settle everything that's left. */
  paidAmount?: number
  paidOn: string
  /** Also log it as income (paid back) or an expense (you repaid). */
  recordCashFlow: boolean
}

/** IOUs and everything that can be done to them, shared by Home and IOUs. */
export const useIous = () => {
  const { symbol } = useCurrency()
  const dispatch = useDispatch<AppDispatch>()
  const dataVersion = useSelector(selectDataVersion)
  const [ious, setIous] = useState<Iou[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [hasFailed, setHasFailed] = useState(false)

  const refetch = useCallback(async () => {
    try {
      const { data } = await axiosInstance.get('/v1/iou')
      setIous(data?.ious ?? [])
      setHasFailed(false)
    } catch {
      setHasFailed(true)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void refetch()
  }, [refetch, dataVersion])

  const run = async (work: () => Promise<void>, fallback: string): Promise<boolean> => {
    try {
      await work()
      dispatch(dataChanged())
      return true
    } catch (error) {
      toast.error(errorMessage(error, fallback))
      return false
    }
  }

  const settle = (iou: Iou, { paidAmount, paidOn, recordCashFlow }: Settlement) =>
    run(async () => {
      const { data } = await axiosInstance.post(`/v1/iou/${iou._id}/settle`, { paidAmount, paidOn, recordCashFlow })
      const isCleared = data?.iou?.status === 'settled'
      const logged = data?.cashFlow?.kind
      const description = logged ? `Added to your ${logged === 'income' ? 'income' : 'expenses'}` : undefined
      if (isCleared) {
        celebrate()
        toast.success(`Settled with ${iou.counterpartyName}`, { description })
      } else {
        toast.success(`${symbol}${fmtAmount(paidAmount ?? 0)} recorded`, { description })
      }
    }, "Couldn't record the payment")

  /** Clears everything open with one person. */
  const settleAll = (name: string, open: Iou[], { paidOn, recordCashFlow }: Settlement) =>
    run(async () => {
      let done = 0
      try {
        for (const iou of open) {
          await axiosInstance.post(`/v1/iou/${iou._id}/settle`, { paidOn, recordCashFlow })
          done += 1
        }
      } catch (error) {
        // What went through stays settled, so show it before reporting the rest
        if (done > 0) dispatch(dataChanged())
        throw error
      }
      celebrate()
      toast.success(`All settled with ${name}`)
    }, "Couldn't settle everything. Check what's still open and try again")

  const writeOff = (iou: Iou) =>
    run(async () => {
      await axiosInstance.post(`/v1/iou/${iou._id}/cancel`)
      toast.success('Written off')
    }, "Couldn't write this off")

  const deleteIou = (iou: Iou) =>
    run(async () => {
      await axiosInstance.delete(`/v1/iou/${iou._id}`)
      toast.success('IOU deleted')
    }, "Couldn't delete the IOU")

  /** Throws, so the form can show what went wrong. */
  const updateIou = async (iou: Iou, payload: IouPayload) => {
    await axiosInstance.patch(`/v1/iou/${iou._id}`, payload)
    dispatch(dataChanged())
    toast.success('Changes saved')
  }

  return { ious, isLoading, hasFailed, refetch, settle, settleAll, writeOff, deleteIou, updateIou }
}

export type IouActions = ReturnType<typeof useIous>
