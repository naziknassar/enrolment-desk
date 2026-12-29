import type { PublicProgram } from '@shared/types'
import { config } from '@/config'

/** Fetched on the server for the first view, then reused in the browser. */
export const usePrograms = () =>
  useFetch<PublicProgram[]>(`${config.apiUrl}/api/public/programs`, {
    key: 'public-programs',
    default: () => [],
  })
