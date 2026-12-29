<script setup lang="ts">
import AppButton from '@/components/ui/AppButton.vue'
import { useT } from '@/i18n'

const t = useT()
</script>

<template>
  <div class="flex flex-col items-center gap-4 py-16 text-center">
    <h1 class="text-2xl font-semibold">{{ t('notFound.title') }}</h1>
    <AppButton variant="primary" :to="{ name: 'dashboard' }">{{ t('notFound.back') }}</AppButton>
  </div>
</template>
