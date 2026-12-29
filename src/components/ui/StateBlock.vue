<script setup lang="ts">
import { errorText, useT } from '@/i18n'
import AppButton from './AppButton.vue'

defineProps<{ loading: boolean; error: string }>()
defineEmits<{ retry: [] }>()

const t = useT()
</script>

<template>
  <div v-if="error" class="card flex flex-col items-center gap-3 py-10 text-center" role="alert">
    <p>{{ errorText(error) }}</p>
    <AppButton @click="$emit('retry')">{{ t('common.retry') }}</AppButton>
  </div>
  <p v-else-if="loading" class="py-10 text-center text-muted" role="status">
    {{ t('common.loading') }}
  </p>
  <slot v-else />
</template>
