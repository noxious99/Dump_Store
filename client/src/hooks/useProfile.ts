import { useCallback, useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'
import { toast } from 'sonner'
import { renewSession, setCurrency } from '@/feature-component/auth/userSlice'
import type { AppDispatch } from '@/store/store'
import type { Profile, ProfileCounts } from '@/types/user'
import { errorMessage } from '@/utils/apiError'
import axiosInstance from '@/utils/axiosInstance'

/** The account behind the profile page, and the changes it allows. */
export const useProfile = () => {
  const dispatch = useDispatch<AppDispatch>()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [counts, setCounts] = useState<ProfileCounts | null>(null)
  const [hasFailed, setHasFailed] = useState(false)
  const [isUploading, setIsUploading] = useState(false)

  const refetch = useCallback(async () => {
    try {
      const { data } = await axiosInstance.get('/v1/user/profile')
      setProfile(data.userInfo)
      setCounts(data.counts ?? null)
      setHasFailed(false)
      // The server's currency wins: it may have changed on another device
      if (data.userInfo?.preferences?.currency) dispatch(setCurrency(data.userInfo.preferences.currency))
    } catch {
      setHasFailed(true)
    }
  }, [dispatch])

  useEffect(() => {
    void refetch()
  }, [refetch])

  const saveName = async (name: string) => {
    const { data } = await axiosInstance.put('/v1/user/profile', { name })
    setProfile(data.userInfo)
    void dispatch(renewSession(true)) // the header reads the name from the session
    toast.success('Name saved')
  }

  const uploadAvatar = async (file: File) => {
    const body = new FormData()
    body.append('avatar', file)
    setIsUploading(true)
    try {
      const { data } = await axiosInstance.post('/v1/user/avatar', body)
      setProfile(data.userInfo)
      void dispatch(renewSession(true))
      toast.success('Photo updated')
    } catch (error) {
      toast.error(errorMessage(error, "Couldn't upload the photo"))
    } finally {
      setIsUploading(false)
    }
  }

  const saveCurrency = async (currency: string, previous: string) => {
    dispatch(setCurrency(currency))
    try {
      await axiosInstance.put('/v1/user/preferences', { currency })
      toast.success(`Amounts now show in ${currency}`)
    } catch (error) {
      dispatch(setCurrency(previous))
      toast.error(errorMessage(error, "Couldn't change the currency"))
    }
  }

  return { profile, counts, hasFailed, isUploading, refetch, saveName, uploadAvatar, saveCurrency }
}
