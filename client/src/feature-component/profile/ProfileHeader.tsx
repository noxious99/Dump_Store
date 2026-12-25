import React from 'react'
import moment from 'moment'
import { Camera, Loader2 } from 'lucide-react'
import { Panel } from '@/components/app/bits'
import type { Profile, ProfileCounts } from '@/types/user'

interface ProfileHeaderProps {
  profile: Profile
  counts: ProfileCounts | null
  isUploading: boolean
  onPickPhoto: (file: File) => void
}

const ProfileHeader: React.FC<ProfileHeaderProps> = ({ profile, counts, isUploading, onPickPhoto }) => {
  const name = profile.name || profile.username
  return (
    <Panel className="p-5">
      <div className="flex items-center gap-4">
        <label className="group relative h-20 w-20 shrink-0 cursor-pointer rounded-full focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary">
          <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-primary/10 text-2xl font-extrabold text-primary">
            {profile.avatar ? <img src={profile.avatar} alt="" className="h-full w-full object-cover" /> : name.charAt(0).toUpperCase()}
          </span>
          <span className="absolute -bottom-0.5 -right-0.5 flex h-8 w-8 items-center justify-center rounded-full border-2 border-card bg-primary text-primary-foreground group-hover:bg-accent">
            {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
          </span>
          <input
            type="file"
            accept="image/*"
            aria-label="Change photo"
            disabled={isUploading}
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = '' // picking the same photo again still counts
              if (file) onPickPhoto(file)
            }}
          />
        </label>
        <div className="min-w-0">
          <h2 className="truncate text-xl font-extrabold tracking-tight">{name}</h2>
          <p className="truncate text-sm text-muted-foreground">@{profile.username}</p>
          {profile.created_at && <p className="text-xs text-muted-foreground">Member since {moment(profile.created_at).format('MMMM YYYY')}</p>}
        </div>
      </div>
      {counts && (
        <dl className="mt-5 grid grid-cols-3 divide-x divide-border border-t border-border pt-4 text-center">
          {[
            { label: 'Records', value: counts.records },
            { label: 'Goals', value: counts.goals },
            { label: 'IOUs', value: counts.ious },
          ].map((item) => (
            <div key={item.label}>
              <dd className="text-lg font-extrabold">{item.value.toLocaleString()}</dd>
              <dt className="text-xs text-muted-foreground">{item.label}</dt>
            </div>
          ))}
        </dl>
      )}
    </Panel>
  )
}

export default ProfileHeader
