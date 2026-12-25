import React from 'react'
import AppSheet from '@/components/app/AppSheet'
import type { Goal, GoalPayload } from '@/types/goal'
import GoalForm from './GoalForm'

interface GoalFormSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  goal: Goal | null
  onSubmit: (payload: GoalPayload) => Promise<void>
}

/** Edit a goal. New goals go through the shared Add sheet. */
const GoalFormSheet: React.FC<GoalFormSheetProps> = ({ open, onOpenChange, goal, onSubmit }) => (
  <AppSheet open={open} onOpenChange={onOpenChange} title="Edit goal" bare>
    <GoalForm goal={goal} onSubmit={onSubmit} />
  </AppSheet>
)

export default GoalFormSheet
