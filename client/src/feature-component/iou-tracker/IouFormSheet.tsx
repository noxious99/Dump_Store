import React from 'react'
import AppSheet from '@/components/app/AppSheet'
import type { Iou, IouPayload } from '@/types/iou'
import IouForm from './IouForm'

interface IouFormSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  iou: Iou | null
  people: string[]
  onSubmit: (payload: IouPayload) => Promise<void>
}

/** Edit an IOU. New ones go through the shared Add sheet. */
const IouFormSheet: React.FC<IouFormSheetProps> = ({ open, onOpenChange, iou, people, onSubmit }) => (
  <AppSheet open={open} onOpenChange={onOpenChange} title="Edit IOU" tall bare>
    <IouForm iou={iou} people={people} onSubmit={onSubmit} />
  </AppSheet>
)

export default IouFormSheet
