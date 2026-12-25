import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { ApiError, errorMessage } from '@/utils/apiError'
import axiosInstance from '@/utils/axiosInstance'
import type { ExportFormat, ExportJobStatus, StartExportParams } from '@/types/export'

const POLL_INTERVAL = 1500
const MAX_WAIT_MS = 60000

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

/**
 * Drives an async export: create the job, poll until ready, then download.
 * The server enforces one in-flight export per user; this mirrors that with a
 * busy guard. The download step is the only web-specific bit (Blob → anchor);
 * a React Native build would swap it for the native share sheet.
 */
export function useExport() {
  const [exporting, setExporting] = useState<ExportFormat | null>(null)
  const busyRef = useRef(false)

  const start = useCallback(async (params: StartExportParams) => {
    if (busyRef.current) return
    busyRef.current = true
    setExporting(params.format)
    try {
      const { data } = await axiosInstance.post('/v1/exports', params)
      const jobId: string | undefined = data?.jobId
      if (!jobId) throw new ApiError("Couldn't start the export")

      const deadline = Date.now() + MAX_WAIT_MS
      let job: ExportJobStatus | null = null
      while (Date.now() < deadline) {
        await sleep(POLL_INTERVAL)
        const res = await axiosInstance.get(`/v1/exports/${jobId}`)
        job = res.data as ExportJobStatus
        if (job.status === 'ready' || job.status === 'failed') break
      }

      if (!job || job.status !== 'ready') {
        throw new ApiError(job?.error || 'The export took too long. Try a shorter period')
      }

      // Download the bytes and hand them to the browser.
      const dl = await axiosInstance.get(`/v1/exports/${jobId}/download`, { responseType: 'blob' })
      const url = window.URL.createObjectURL(dl.data as Blob)
      const a = document.createElement('a')
      a.href = url
      a.download = job.filename || `tracero-export.${params.format}`
      document.body.appendChild(a)
      a.click()
      a.remove()
      window.URL.revokeObjectURL(url)

      toast.success(`${params.format.toUpperCase()} exported`)
    } catch (err) {
      console.error('Export failed:', err)
      toast.error(errorMessage(err, "Couldn't export your data"))
    } finally {
      busyRef.current = false
      setExporting(null)
    }
  }, [])

  return { exporting, start }
}
