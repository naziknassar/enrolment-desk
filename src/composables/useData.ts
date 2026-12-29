import { useQuery, type EntryKey } from '@pinia/colada'
import { computed } from 'vue'
import { errorCode } from './errorCode'

/** A cached query in the shape the screens use: an error code, and a loading flag for first load. */
export function useData<T>(key: () => EntryKey, query: () => Promise<T>) {
  const state = useQuery({
    key,
    query,
    // Keeps the old list on screen while a new filter or page loads.
    placeholderData: (previous: T | undefined) => previous,
    staleTime: 10_000,
  })

  return {
    data: state.data,
    error: computed(() => (state.error.value ? errorCode(state.error.value) : '')),
    loading: computed(() => state.isLoading.value),
    fresh: computed(() => state.asyncStatus.value === 'idle' && state.status.value === 'success'),
    run: () => void state.refetch(),
  }
}
