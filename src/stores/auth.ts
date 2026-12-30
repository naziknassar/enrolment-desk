import { DEMO_PREFIX } from '@shared/constants'
import type { Role, User } from '@shared/types'
import type { LoginInput } from '@shared/schemas'
import { useQueryCache } from '@pinia/colada'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { api } from '@/api'
import { tokenStore } from '@/api/client'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const isAdmin = computed(() => user.value?.role === 'admin')
  /** A one-click demo session, where the API refuses the risky actions. */
  const isVisitor = computed(() => user.value?.id.startsWith(DEMO_PREFIX) ?? false)
  const cache = useQueryCache()

  // One role must never see data cached for another.
  const forget = () => cache.getEntries().forEach((entry) => cache.remove(entry))

  function start(session: { user: User; token: string }) {
    forget()
    tokenStore.set(session.token)
    user.value = session.user
  }

  function signOut() {
    tokenStore.clear()
    user.value = null
    forget()
  }

  /** Brings back a session after a page reload. */
  async function restore() {
    if (user.value || !tokenStore.get()) return
    user.value = await api.me().catch(() => null)
  }

  return {
    user,
    isAdmin,
    isVisitor,
    signOut,
    restore,
    login: async (input: LoginInput) => start(await api.login(input)),
    demoLogin: async (role: Role) => start(await api.demoLogin(role)),
  }
})
