import { useQueryCache } from '@pinia/colada'
import { watch } from 'vue'
import { tokenStore } from '@/api/client'
import { config } from '@/config'
import { useAuthStore } from '@/stores/auth'

const RETRY_MS = 5_000

/** Reads the event stream with fetch, because EventSource cannot send the sign-in token. */
async function listen(signal: AbortSignal, onChange: () => void) {
  while (!signal.aborted) {
    try {
      const response = await fetch(`${config.apiUrl}/api/events`, {
        headers: { Authorization: `Bearer ${tokenStore.get()}` },
        signal,
      })
      if (response.status === 401) return
      if (!response.ok || !response.body) throw new Error('unavailable')
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        if (value.includes('data:')) onChange()
      }
    } catch {
      // Offline or the server restarted: wait, then try again.
    }
    await new Promise((resolve) => setTimeout(resolve, RETRY_MS))
  }
}

export function useLiveUpdates() {
  const auth = useAuthStore()
  const cache = useQueryCache()

  watch(
    () => auth.user?.id,
    (id, _previous, onCleanup) => {
      if (!id) return
      const controller = new AbortController()
      void listen(controller.signal, () => void cache.invalidateQueries())
      onCleanup(() => controller.abort())
    },
    { immediate: true },
  )
}
