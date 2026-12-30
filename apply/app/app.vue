<script setup lang="ts">
import DemoBanner from '@/components/DemoBanner.vue'
import ThemeToggle from '@/components/ThemeToggle.vue'
import AppButton from '@/components/ui/AppButton.vue'
import ToastHost from '@/components/ui/ToastHost.vue'
import { config } from '@/config'
import { useT } from '@/i18n'

const t = useT()
useHead({ titleTemplate: (title) => `${title} · ${t('app.name')}` })
</script>

<template>
  <a href="#content" class="sr-only focus:not-sr-only focus:absolute focus:p-3">{{ t('app.skip') }}</a>
  <DemoBanner />
  <header class="border-b border-line bg-surface">
    <div class="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-4 py-3">
      <NuxtLink to="/" class="rounded-lg font-semibold">
        {{ t('app.name') }} · {{ t('apply.siteName') }}
      </NuxtLink>
      <div class="ml-auto flex items-center gap-3">
        <AppButton v-if="config.dashboardUrl" :href="config.dashboardUrl">
          {{ t('apply.dashboard') }}
        </AppButton>
        <!-- The saved theme is only known in the browser. -->
        <ClientOnly><ThemeToggle /></ClientOnly>
      </div>
    </div>
  </header>
  <main id="content" class="mx-auto max-w-3xl px-4 py-6">
    <NuxtPage />
  </main>
  <ToastHost />
</template>
