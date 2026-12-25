import React from 'react'
import { Switch } from '@/components/ui/switch'

/** Whether a payment also lands in income or expenses. */
const CashFlowToggle: React.FC<{ checked: boolean; onChange: (checked: boolean) => void; label: string }> = ({ checked, onChange, label }) => (
  <label className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-xl bg-grey-x100 px-3.5 py-2.5 text-sm font-medium">
    {label}
    <Switch checked={checked} onCheckedChange={onChange} />
  </label>
)

export default CashFlowToggle
