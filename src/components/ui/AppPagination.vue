<script setup lang="ts">
import { computed } from 'vue'
import { useT } from '@/i18n'
import AppButton from './AppButton.vue'

const props = defineProps<{ page: number; total: number; pageSize: number }>()
defineEmits<{ go: [page: number] }>()

const t = useT()
const pages = computed(() => Math.max(1, Math.ceil(props.total / props.pageSize)))
</script>

<template>
  <nav v-if="pages > 1" class="mt-4 flex items-center justify-between" :aria-label="t('pagination.label')">
    <AppButton :disabled="page <= 1" @click="$emit('go', page - 1)">
      {{ t('pagination.previous') }}
    </AppButton>
    <span class="text-sm text-muted">{{ t('pagination.page', { page, pages }) }}</span>
    <AppButton :disabled="page >= pages" @click="$emit('go', page + 1)">
      {{ t('pagination.next') }}
    </AppButton>
  </nav>
</template>
