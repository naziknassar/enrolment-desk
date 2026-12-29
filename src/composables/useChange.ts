import { useMutation, useQueryCache } from '@pinia/colada'

/** Runs a change, then marks cached data stale so every screen shows the result. */
export function useChange() {
  const cache = useQueryCache()
  const { mutateAsync } = useMutation({
    mutation: (change: () => Promise<void>) => change(),
    onSuccess: () => {
      void cache.invalidateQueries()
    },
  })
  return mutateAsync
}
