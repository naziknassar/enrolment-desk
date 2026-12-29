import { ref } from 'vue'
import { errorText } from '@/i18n'
import { useToastStore } from '@/stores/toasts'
import { errorCode } from './errorCode'
import { useChange } from './useChange'

/** Runs a change that has no form, and reports a failure. */
export function useAction() {
  const busy = ref(false)
  const toasts = useToastStore()
  const change = useChange()

  async function act(action: () => Promise<void>) {
    if (busy.value) return
    busy.value = true
    try {
      await change(action)
    } catch (caught) {
      toasts.push(errorText(errorCode(caught)), 'danger')
    } finally {
      busy.value = false
    }
  }

  return { busy, act }
}
