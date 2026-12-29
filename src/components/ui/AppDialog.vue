<script setup lang="ts">
import { X } from '@lucide/vue'
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
} from 'reka-ui'
import { useT } from '@/i18n'

const open = defineModel<boolean>('open', { required: true })

defineProps<{ title: string; description?: string }>()

const t = useT()
</script>

<template>
  <DialogRoot v-model:open="open">
    <DialogPortal>
      <DialogOverlay class="fixed inset-0 z-40 bg-overlay" />
      <DialogContent
        class="card fixed top-1/2 left-1/2 z-40 max-h-[90vh] w-[min(92vw,28rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto"
        :aria-describedby="description ? undefined : ''"
      >
        <div class="mb-3 flex items-start justify-between gap-3">
          <DialogTitle class="text-lg font-semibold">{{ title }}</DialogTitle>
          <DialogClose class="cursor-pointer rounded p-1 text-muted" :aria-label="t('common.close')">
            <X :size="18" aria-hidden="true" />
          </DialogClose>
        </div>
        <DialogDescription v-if="description" class="mb-4 text-sm text-muted">
          {{ description }}
        </DialogDescription>
        <slot />
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
