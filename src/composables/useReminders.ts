import { api } from '@/api'
import { useT } from '@/i18n'
import { useToastStore } from '@/stores/toasts'
import { useAction } from './useAction'

export function useReminders() {
  const t = useT()
  const toasts = useToastStore()
  const { busy, act } = useAction()

  /** One student, or everyone overdue when no id is given. */
  const send = (studentId?: number) =>
    act(async () => {
      const result = await api.sendReminders(studentId)
      toasts.push(
        t(result.canSend ? 'reminders.sent' : 'reminders.previewed', { ...result, canSend: '' }),
        result.failed ? 'danger' : 'success',
      )
    })

  return { busy, send }
}
