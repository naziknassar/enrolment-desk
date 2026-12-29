import { computed, shallowRef } from 'vue'

/** The item waiting for a delete to be confirmed, and whether to ask. */
export function useRemoval<T>() {
  const removing = shallowRef<T | null>(null)
  const removeOpen = computed({
    get: () => removing.value !== null,
    set: (open) => {
      if (!open) removing.value = null
    },
  })
  return { removing, removeOpen }
}
