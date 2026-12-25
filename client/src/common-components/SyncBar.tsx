import React, { useState } from 'react'
import { CircleAlert, CloudOff } from 'lucide-react'
import { smallButton } from '@/components/app/styles'
import { useSync } from '@/hooks/useSync'

const Strip: React.FC<{ icon: React.ReactNode; children: React.ReactNode; action: React.ReactNode }> = ({ icon, children, action }) => (
  <div role="status" className="flex items-center gap-3 rounded-2xl border border-border bg-card py-2 pl-4 pr-2">
    {icon}
    <p className="min-w-0 flex-1 text-sm">{children}</p>
    {action}
  </div>
)

/** Says when the app is offline and what is waiting to be sent. Nothing when all is well. */
const SyncBar: React.FC<{ userId: string }> = ({ userId }) => {
  const { waiting, rejected, isReachable, retry, discard } = useSync(userId)
  const [isBusy, setIsBusy] = useState(false)
  if (isReachable && waiting === 0 && rejected.length === 0) return null

  const entries = waiting === 1 ? '1 entry is' : `${waiting} entries are`
  return (
    <div className="mx-auto max-w-6xl space-y-2 px-4 pb-3 pt-1 lg:px-8 lg:pt-4 xl:pb-0 xl:pt-6 2xl:max-w-7xl">
      {(waiting > 0 || !isReachable) && (
        <Strip
          icon={<CloudOff className="h-5 w-5 shrink-0 text-muted-foreground" />}
          action={
            <button
              type="button"
              disabled={isBusy}
              onClick={async () => {
                setIsBusy(true)
                await retry()
                setIsBusy(false)
              }}
              className={smallButton}
            >
              Try now
            </button>
          }
        >
          {waiting > 0 ? `${entries} saved on this device and will sync when you're online.` : "You're offline. These are the last numbers we had."}
        </Strip>
      )}
      {rejected.map((item) => (
        <Strip
          key={item.id}
          icon={<CircleAlert className="h-5 w-5 shrink-0 text-warning" />}
          action={<button type="button" onClick={() => discard(item.id)} className={smallButton}>Discard</button>}
        >
          <span className="font-semibold">{item.label}</span> couldn't be saved. {item.problem}
        </Strip>
      ))}
    </div>
  )
}

export default SyncBar
