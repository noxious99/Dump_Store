import React from 'react'
import { Download, Loader2 } from 'lucide-react'
import { quietButton } from '@/components/app/styles'
import { useCurrency } from '@/hooks/useCurrency'
import { useExport } from '@/hooks/useExport'
import type { ExportFormat } from '@/types/export'

const FORMATS: { value: ExportFormat; label: string }[] = [
  { value: 'csv', label: 'CSV' },
  { value: 'pdf', label: 'PDF' },
]

/** Downloads the records between two dates. */
const ExportButtons: React.FC<{ from: string; to: string; label: string }> = ({ from, to, label }) => {
  const { symbol, currency } = useCurrency()
  const { exporting, start } = useExport()

  return (
    <div className="grid grid-cols-2 gap-2">
      {FORMATS.map((format) => (
        <button
          key={format.value}
          type="button"
          disabled={exporting !== null}
          onClick={() => void start({ format: format.value, from, to, label, currency, symbol })}
          className={`${quietButton} px-2`}
        >
          {exporting === format.value ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          {format.label}
        </button>
      ))}
    </div>
  )
}

export default ExportButtons
