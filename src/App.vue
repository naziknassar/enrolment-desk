<script setup lang="ts">
import { GraduationCap, LogOut } from '@lucide/vue'
import { computed } from 'vue'
import { RouterLink, RouterView, useRouter } from 'vue-router'
import DemoBanner from '@/components/DemoBanner.vue'
import ThemeToggle from '@/components/ThemeToggle.vue'
import AppButton from '@/components/ui/AppButton.vue'
import ToastHost from '@/components/ui/ToastHost.vue'
import { useLiveUpdates } from '@/composables/useLiveUpdates'
import { useOnline } from '@/composables/useOnline'
import { useT } from '@/i18n'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const t = useT()
const online = useOnline()
useLiveUpdates()

const allLinks = [
  { to: { name: 'dashboard' }, label: 'nav.dashboard', adminOnly: false },
  { to: { name: 'students' }, label: 'nav.students', adminOnly: false },
  { to: { name: 'programs' }, label: 'nav.programs', adminOnly: true },
  { to: { name: 'users' }, label: 'nav.users', adminOnly: true },
  { to: { name: 'activity' }, label: 'nav.activity', adminOnly: true },
] as const
const links = computed(() => allLinks.filter((link) => !link.adminOnly || auth.isAdmin))

async function signOut() {
  auth.signOut()
  await router.push({ name: 'login' })
}
</script>

<template>
  <a href="#content" class="sr-only focus:not-sr-only focus:absolute focus:p-3">{{ t('app.skip') }}</a>
  <DemoBanner />
  <header class="border-b border-line bg-surface print:hidden">
    <div class="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
      <RouterLink :to="{ name: 'dashboard' }" class="flex items-center gap-2 rounded-lg font-semibold">
        <GraduationCap :size="22" class="text-brand" aria-hidden="true" />
        {{ t('app.name') }}
      </RouterLink>
      <nav v-if="auth.user" class="order-last flex w-full gap-1 overflow-x-auto md:order-none md:w-auto" :aria-label="t('nav.label')">
        <RouterLink
          v-for="link in links"
          :key="link.label"
          :to="link.to"
          class="rounded-lg px-3 py-1.5 text-sm text-muted hover:text-ink"
          exact-active-class="bg-sunken !text-ink font-medium"
        >
          {{ t(link.label) }}
        </RouterLink>
      </nav>
      <div class="ml-auto flex items-center gap-3">
        <span v-if="auth.user" class="hidden text-sm text-muted sm:inline">
          {{ t(`roles.${auth.user.role}`) }}
        </span>
        <ThemeToggle />
        <AppButton v-if="auth.user" variant="ghost" :aria-label="t('nav.signOut')" @click="signOut">
          <LogOut :size="16" aria-hidden="true" />
          <span class="hidden sm:inline">{{ t('nav.signOut') }}</span>
        </AppButton>
      </div>
    </div>
  </header>
  <p v-if="!online" class="bg-warning-soft px-4 py-2 text-center text-sm text-warning" role="status">
    {{ t('app.offline') }}
  </p>
  <main id="content" class="mx-auto max-w-6xl px-4 py-6">
    <RouterView :key="$route.path" />
  </main>
  <ToastHost />
</template>
