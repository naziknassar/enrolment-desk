<script setup lang="ts">
import type { NuxtError } from '#app'
import AppButton from '@/components/ui/AppButton.vue'
import { useT } from '@/i18n'

const { error } = defineProps<{ error: NuxtError }>()

const t = useT()
const title = computed(() => t(error.statusCode === 404 ? 'notFound.title' : 'errors.network'))
useSeoMeta({ title: () => title.value })
</script>

<template>
  <main class="flex flex-col items-center gap-4 px-4 py-16 text-center">
    <h1 class="text-2xl font-semibold">{{ title }}</h1>
    <AppButton variant="primary" @click="clearError({ redirect: '/' })">
      {{ t('apply.back') }}
    </AppButton>
  </main>
</template>
