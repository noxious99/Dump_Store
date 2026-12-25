import { toast } from 'sonner'

/**
 * Hand a message to whatever can send it: WhatsApp when there's a number,
 * then the phone's share menu, then the clipboard. Web only.
 */
export const sendReminder = async (text: string, whatsapp: string | null) => {
  if (whatsapp) {
    window.open(`https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
    return
  }
  if (navigator.share) {
    try {
      await navigator.share({ text })
      return
    } catch (error) {
      if ((error as Error).name === 'AbortError') return // closed the share menu
    }
  }
  try {
    await navigator.clipboard.writeText(text)
    toast.success('Reminder copied', { description: 'Paste it into any chat.' })
  } catch {
    toast.error("Couldn't copy the reminder")
  }
}
