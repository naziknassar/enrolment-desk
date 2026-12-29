import { listQuerySchema, type ListQuery } from '@shared/schemas'
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

/** The filters live in the address bar, so a list can be bookmarked and Back works. */
export function useStudentFilters() {
  const route = useRoute()
  const router = useRouter()

  const filters = computed<ListQuery>(() => {
    const parsed = listQuerySchema.safeParse({ ...route.query, pageSize: undefined })
    return parsed.success ? parsed.data : listQuerySchema.parse({})
  })

  function setFilters(changes: Record<string, string | number | undefined>) {
    const query: Record<string, string> = {}
    // Any change other than paging goes back to the first page.
    for (const [key, value] of Object.entries({ ...route.query, page: undefined, ...changes })) {
      if (value !== undefined && value !== '') query[key] = String(value)
    }
    void router.replace({ query })
  }

  const clear = () => void router.replace({ query: {} })

  return { filters, setFilters, clear }
}
