<script setup lang="ts">
import { X } from '@lucide/vue'
import { watch } from 'vue'
import { useT } from '@/i18n'
import { useToastStore } from '@/stores/toasts'

const VISIBLE_MS = 5000
const store = useToastStore()
const t = useT()

watch(
  () => store.toasts.at(-1)?.id,
  (id) => {
    if (id) setTimeout(() => store.remove(id), VISIBLE_MS)
  },
)
</script>

<template>
  <div class="fixed inset-x-4 bottom-4 z-50 flex flex-col items-end gap-2" aria-live="polite">
    <div
      v-for="toast in store.toasts"
      :key="toast.id"
      class="flex max-w-sm items-center gap-3 rounded-lg border border-line bg-surface px-4 py-3 text-sm shadow-lg"
      :class="toast.tone === 'danger' ? 'text-danger' : 'text-success'"
    >
      <span>{{ toast.message }}</span>
      <button
        type="button"
        class="cursor-pointer text-muted"
        :aria-label="t('common.close')"
        @click="store.remove(toast.id)"
      >
        <X :size="16" aria-hidden="true" />
      </button>
    </div>
  </div>
</template>
